/**
 * 默认的项目配置
 * 这属于业务管理的公共代码，每个业务都可以自定义这一块
 */
import { createEmptyDocument, createTextElement, type EditorDocument } from '@ydesign/core/headless';
import type { ApiResponse } from './utils/use-axios';

import { makeAutoObservable, runInAction } from 'mobx';
import { createContext, useContext } from 'react';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { replaceGlobalFonts } from '@ydesign/react-editor/utils/fonts';
import { unitToPx } from '@ydesign/react-editor/utils/unit';
import { resourcesDetail, recordDetail, uploadImage, updateRecord, createRecord, teamFontList } from './utils/api';
import axios, { getAccessToken } from './utils/use-axios';
import { v4 as uuidv4 } from 'uuid';

// 将初始内容直接传给 createStore，不产生可撤销操作或自动保存事件。
export function createInitialDocument(params: URLSearchParams) {
  const document = createEmptyDocument();
  const page = document.pages[0];
  if (params.get('createEmptyPoster') === 'true') {
    const unit = params.get('unit') || 'px';
    document.unit = unit;
    const toPx = (key: string) => {
      const px = unitToPx({ unitVal: Number(params.get(key)), unit, dpi: document.dpi });
      return Number.isFinite(px) && px > 0 ? Math.max(1, Math.round(px)) : 1080;
    };
    page.width = toPx('width');
    page.height = toPx('height');
    const info = params.get('createInfo');
    if (info) {
      try {
        const color = JSON.parse(info)?.bg?.backgroundColor;
        if (typeof color === 'string') page.background = color;
      } catch {
        console.warn('无法解析 createInfo，使用默认背景');
      }
    }
  } else if (!params.get('id')) {
    page.children.push(createTextElement({
      id: uuidv4(),
      text: '双击编辑文字',
      fontFamily: 'Roboto',
      fontSize: 64,
      width: 400,
      x: 340,
      y: 500,
    }));
  }
  return document;
}

const getFromStorage = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
};

const setToStorage = (key: string, value: any) => {
  try {
    localStorage.setItem(key, value);
  } catch (e) {}
};

interface ProjectOptions {
  store: StoreType;
}

class Project {
  private saveTimeout: ReturnType<typeof setTimeout> | null = null;
  private saving = false; // 是否正在保存中（防止并发）
  private pendingSave = false; // 保存期间是否有新的变更请求
  store: StoreType;
  id = '';
  type = '';
  createEmptyPoster = false;
  name = '';
  user = {};
  skipSaving = false;
  status = 'loading'; // 'loading' or 'save' or 'has-changes' or 'saving' or 'saved'
  language = getFromStorage('ydesign-language') || navigator.language || 'en';
  designsLength = 0;

  // 保存各种路由处理
  urls = {
    editorUrl: '/design',
  };

  constructor({ store }: ProjectOptions) {
    this.store = store;
    makeAutoObservable(this, { store: false });

    store.on('change', () => {
      if (this.status === 'loading' || this.skipSaving) return;
      this.requestSave();
    });
  }

  setLanguage(lang: string) {
    this.language = lang;
    setToStorage('ydesign-language', lang);
  }

  requestSave() {
    this.status = 'has-changes';
    if (this.saveTimeout) {
      return;
    }
    this.saveTimeout = setTimeout(() => {
      this.saveTimeout = null;
      runInAction(() => {
        // 如果正在保存中，标记需要再次保存，等本次 save 完成后自动重新触发
        if (this.saving) {
          this.pendingSave = true;
          return;
        }
        this.save();
      });
    }, 5000);
  }

  /**
   * 加载数据
   * @param data JSON数据
   */
  async firstLoad(data?: EditorDocument) {
    this.status = 'loading';
    const params = new URLSearchParams(window.location.search);
    this.createEmptyPoster = params.get('createEmptyPoster') === 'true';
    this.type = params.get('type') || '';
    this.id = params.get('id') || '';
    try {
      if (data) {
        await this.store.loadJSON(data);
      } else if (this.id) {
        await this.loadById(this.id, this.type);
      } else if (this.createEmptyPoster && params.get('open')) {
        const { width, height } = this.store.activePage;
        await this.store.addImage({ src: decodeURIComponent(params.get('open')!), width, height, x: 0, y: 0 });
      }
    } catch (error) {
      // 不允许空白页覆盖未能加载的远程设计稿。
      runInAction(() => {
        this.skipSaving = true;
      });
      console.error('加载设计稿失败', error);
    } finally {
      runInAction(() => {
        this.status = 'save';
      });
    }
  }

  /**
   * 加载远程数据
   * @param id 模板id
   * @param type 来源类型
   * @returns
   */
  async loadById(id?: string, type?: string) {
    if (id) {
      // 个人资产
      if (type === 'me') {
        const post = resourcesDetail(id);
        const res = await axios.post<unknown, ApiResponse<{ content: EditorDocument; name: string }>>(post.url, post.data);
        const { content, name } = res.result;
        runInAction(() => {
          this.name = name;
        });
        await this.store.loadJSON(content);
        return;
      }

      // 作图记录
      if (type === 'record') {
        const post = recordDetail(id);
        const res = await axios.get<unknown, ApiResponse<{ content: EditorDocument; name: string }>>(post.url);
        const { content, name } = res.result;
        runInAction(() => {
          this.name = name;
        });
        await this.store.loadJSON(content);
        return;
      }

      console.log('没有匹配到的来源');
    } else {
      console.log('没有id无法获取远程数据');
    }
  }

  updateUrlWithProjectId(id?: string, type?: string) {
    const projectId = id || this.id;
    const projectType = type || this.type;
    if (!projectId) {
      window.history.replaceState({}, '', `/`);
      return;
    }
    const params = new URLSearchParams({ id: projectId, type: projectType });
    window.history.replaceState({}, '', `${this.urls.editorUrl}?${params.toString()}`);
  }

  /**
   * 保存数据
   * - 保存到线上
   */
  async save() {
    if (this.skipSaving) {
      console.warn('skipSaving is true, skip save');
      return;
    }
    if (!getAccessToken()) {
      this.status = 'save';
      return;
    }

    if (this.saving) {
      runInAction(() => {
        this.pendingSave = true;
      });
      return;
    }
    runInAction(() => {
      this.saving = true;
      this.status = 'saving';
    });
    try {
      // 保存整份 v2 文档，当前页封面和尺寸作为记录元数据单独上传。
      const content = this.store.toJSON();
      const blob: Blob = await this.store.editor.commands.exportImage({ format: 'jpeg', quality: 0.8 });
      if (blob) {
        const { url, width, height } = await this.uploadFileToCos(blob);

        if (this.createEmptyPoster || this.type !== 'record') {
          // 空白画布或个人资源 → 创建作图记录
          const post = createRecord({
            thumbnailUrl: url,
            width,
            height,
            content,
            name: this.name,
            filename: this.name,
            sourceResourcesId: uuidv4(),
          });
          const recordRes = await axios.post<unknown, ApiResponse<{ id: string }>>(post.url, post.data);
          if (recordRes.result) {
            const record = recordRes.result;
            runInAction(() => {
              this.id = record.id;
              this.type = 'record';
              this.createEmptyPoster = false;
            });
            this.updateUrlWithProjectId(record.id, 'record');
          }
        } else {
          // 已有作图记录 → 更新
          const post = updateRecord(this.id, {
            thumbnailUrl: url,
            width,
            height,
            content,
            name: this.name,
          });
          await axios.patch(post.url, post.data);
        }
      }
    } catch (error) {
      console.error('save error', error);
      const message = error instanceof Error ? error.message : String(error);
      alert(`保存失败：${message}`);
    }
    runInAction(() => {
      this.status = 'saved';
      this.saving = false;

      // 保存期间有新的变更请求，自动再次保存
      if (this.pendingSave) {
        this.pendingSave = false;
        this.requestSave();
      }
    });
  }

  // 设置全局字体列表
  async getGlobalFont(fonts?: Parameters<typeof replaceGlobalFonts>[0]) {
    if (fonts?.length) {
      replaceGlobalFonts(fonts);
      return fonts;
    } else {
      if (!getAccessToken()) return;
      // 获取当前团队字体
      const postTeam = teamFontList();
      const teamFonts = await axios.get<unknown, ApiResponse<
        {
          previewUrl: string;
          url: string;
          fontFamily: {
            en: string;
            zh: string;
          };
          postscriptName: string;
        }[]
      >>(postTeam.url);

      // 格式化一下
      const fonts = teamFonts.result.map(item => ({
        name: item.fontFamily.zh,
        url: item.url,
        fontFamily: item.postscriptName,
        img: item.previewUrl,
      }));
      console.log('fonts', fonts);
      // 然后把两个字体拼在一起
      replaceGlobalFonts(fonts);
      return fonts;
    }
  }

  // 上传文件到cos，返回上传后的url
  async uploadFileToCos(file: Blob): Promise<{ url: string; width: number; height: number }> {
    const uploadFile = file instanceof File ? file : new File([file], 'cover.jpg', { type: file.type || 'image/jpeg' });
    const post = uploadImage();
    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('isTemporary', 'true');
    const res = await axios.post<unknown, ApiResponse<{ url: string; width: number; height: number }>>(post.url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.result;
  }
}

export const ProjectContext = createContext<Project | null>(null);

export const useProject = (): Project => {
  const project = useContext(ProjectContext);
  if (!project) {
    throw new Error('useProject must be used within a ProjectProvider');
  }
  return project;
};

export const createProject = (options: ProjectOptions) => new Project(options);
export type ProjectType = InstanceType<typeof Project>;
export default createProject;
