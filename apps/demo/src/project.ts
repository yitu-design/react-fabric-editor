import { makeAutoObservable, runInAction } from 'mobx';
import { createContext, useContext } from 'react';
import { v4 as uuid } from 'uuid';
import { importDocument, type DesignDocument } from '@ydesign/core';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { replaceGlobalFonts, type FONT } from '@ydesign/react-editor/utils/fonts';
import { createRecord, recordDetail, resourcesDetail, teamFontList, updateRecord, uploadImage } from './utils/api';
import axios, { hasApiToken, type ApiResponse } from './utils/use-axios';

const DRAFT_STORAGE_KEY = 'ydesign-demo-draft';

function readStorage(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

interface ProjectOptions {
  store: StoreType;
}

type StoredDesign = { content: DesignDocument | string; name?: string };

/** MobX 只管理宿主的界面状态。文档和历史始终从当前编辑器实例读取。 */
class Project {
  readonly store: StoreType;
  private readonly unsubscribe: () => void;
  private saveTimeout?: ReturnType<typeof setTimeout>;
  private draftTimeout?: ReturnType<typeof setTimeout>;
  private saving = false;
  private disposed = false;
  id = '';
  type = '';
  name = '';
  skipSaving = false;
  status = 'loading';
  language = readStorage('ydesign-language') || navigator.language || 'en';
  urls = { editorUrl: import.meta.env.BASE_URL };

  constructor({ store }: ProjectOptions) {
    this.store = store;
    this.unsubscribe = store.on('change', () => this.requestSave());
    makeAutoObservable(this, { store: false });
  }

  dispose() {
    this.disposed = true;
    this.unsubscribe();
    this.cancelTimers();
  }

  private cancelTimers() {
    clearTimeout(this.saveTimeout);
    clearTimeout(this.draftTimeout);
    this.saveTimeout = undefined;
    this.draftTimeout = undefined;
  }

  private get draftKey() {
    return this.id ? `${DRAFT_STORAGE_KEY}:${this.type}:${this.id}` : DRAFT_STORAGE_KEY;
  }

  persistDraft() {
    if (this.status === 'loading' || this.disposed) return false;
    try {
      localStorage.setItem(this.draftKey, JSON.stringify(this.store.toJSON()));
      return true;
    } catch (error) {
      console.warn('本地草稿写入失败', error);
      return false;
    }
  }

  setLanguage(lang: string) {
    this.language = lang;
    try {
      localStorage.setItem('ydesign-language', lang);
    } catch {
      // 浏览器禁用存储时仍允许本次切换。
    }
  }

  /** 只订阅文档命令和历史。加载、排版、切页、选区、视口不会触发保存。 */
  requestSave() {
    if (this.status === 'loading' || this.skipSaving || this.disposed) return;
    this.status = 'has-changes';
    this.draftTimeout ??= setTimeout(() => {
      runInAction(() => {
        this.draftTimeout = undefined;
        this.persistDraft();
      });
    }, 800);
    if (this.saving) return;
    this.saveTimeout ??= setTimeout(() => void this.save(), 5000);
  }

  async firstLoad(data?: DesignDocument) {
    this.cancelTimers();
    this.status = 'loading';
    try {
      if (data) {
        await this.store.loadJSON(data);
      } else {
        const params = new URLSearchParams(window.location.search);
        if (params.get('createEmptyPoster') !== 'true') {
          await this.loadById(params.get('id') || '', params.get('type') || '');
        }
      }
    } finally {
      runInAction(() => { this.status = 'save'; });
    }
  }

  async loadById(id = '', type = '') {
    if (!id || type === 'local') {
      this.id = id;
      this.type = type;
      const draft = readStorage(this.draftKey);
      if (!draft) return;
      const { document } = importDocument(draft);
      await this.store.loadJSON(document);
      runInAction(() => { this.name = document.custom?.source === 'psd-import' ? document.pages[0].name || '' : 'Untitled'; });
      return;
    }

    const request = type === 'me' ? resourcesDetail(id) : recordDetail(id);
    const { result } = await axios.request<unknown, ApiResponse<StoredDesign>>(request);
    const { document } = importDocument(result.content);
    await this.store.loadJSON(document);
    runInAction(() => {
      this.id = id;
      this.type = type;
      this.name = result.name || '';
    });
  }

  /** PSD 保持在新标签页打开，不覆盖当前工程。无登录态时使用独立本地草稿。 */
  async importPsd(content: DesignDocument, filename: string) {
    const { width, height, name } = content.pages[0];
    if (!hasApiToken()) {
      const id = uuid();
      localStorage.setItem(`${DRAFT_STORAGE_KEY}:local:${id}`, JSON.stringify(content));
      return `${this.urls.editorUrl}?id=${id}&type=local`;
    }
    const request = createRecord({ sourceResourcesId: uuid(), content, width, height, filename, name });
    const { result } = await axios.request<unknown, ApiResponse<{ id: string }>>(request);
    return `${this.urls.editorUrl}?id=${encodeURIComponent(result.id)}&type=record`;
  }

  async save() {
    if (this.status === 'loading' || this.skipSaving || this.disposed || this.saving) return;
    this.cancelTimers();
    this.saving = true;
    this.status = 'saving';
    let saved = this.persistDraft();
    try {
      if (!hasApiToken() || this.type === 'local') return;
      const content = this.store.toJSON();
      const { width, height, id: pageId } = this.store.activePage;
      const cover: Blob = await this.store.editor.commands.exportImage({ pageId, format: 'jpeg', quality: 0.8 });
      const { url: thumbnailUrl } = await this.uploadFileToCos(cover);
      const data = { content, width, height, name: this.name || 'Untitled', thumbnailUrl };
      if (this.id && this.type === 'record') {
        await axios.request(updateRecord(this.id, data));
      } else {
        const request = createRecord({ ...data, sourceResourcesId: this.id || uuid() });
        const { result } = await axios.request<unknown, ApiResponse<{ id: string }>>(request);
        runInAction(() => {
          this.id = result.id;
          this.type = 'record';
        });
        window.history.replaceState({}, '', `${this.urls.editorUrl}?id=${encodeURIComponent(this.id)}&type=record`);
      }
      saved = true;
    } catch (error) {
      saved = false;
      console.error('保存失败', error);
    } finally {
      runInAction(() => {
        this.saving = false;
        if (this.status === 'has-changes') this.requestSave();
        else this.status = saved ? 'saved' : 'has-changes';
      });
    }
  }

  async getGlobalFont(fonts?: FONT[]) {
    if (fonts?.length) return replaceGlobalFonts(fonts);
    if (!hasApiToken()) return;
    type TeamFont = { previewUrl: string; url: string; fontFamily: { zh: string }; postscriptName: string };
    const { result } = await axios.get<unknown, ApiResponse<TeamFont[]>>(teamFontList().url);
    replaceGlobalFonts(result.map(item => ({
      name: item.fontFamily.zh,
      url: item.url,
      fontFamily: item.postscriptName,
      img: item.previewUrl,
    })));
  }

  async uploadFileToCos(file: Blob) {
    const data = new FormData();
    const filename = file instanceof File ? file.name : file.type === 'image/jpeg' ? 'cover.jpg' : 'upload.png';
    data.append('file', file, filename);
    data.append('isTemporary', 'true');
    const response = await axios.post<unknown, ApiResponse<{ url: string; width: number; height: number }>>(uploadImage().url, data);
    return response.result;
  }
}

export const ProjectContext = createContext<Project | null>(null);

export const useProject = (): Project => {
  const project = useContext(ProjectContext);
  if (!project) throw new Error('useProject must be used within a ProjectProvider');
  return project;
};

export const createProject = (options: ProjectOptions) => new Project(options);
export type ProjectType = InstanceType<typeof Project>;
export default createProject;
