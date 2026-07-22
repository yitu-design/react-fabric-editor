/**
 * Demo 业务层 Project：自动保存、远程拉取、本地多页草稿。
 *
 * 主流程：
 * - 画布 change → schedulePersistDraft（本地）+ requestSave（远程，需 token）
 * - 加载 / 切页进行中 / 批量补缩略图：跳过保存（Canvas 过渡态不可信）
 * - 切页事务结束（_switchingPage true→false）→ 显式落盘（写入新的 activePageId）
 * - firstLoad / loadById → store.loadJSON（支持多页 DesignDocument）
 * - save → toDocumentJSON 作为 content 上传
 *
 * 本地草稿 key：ydesign-demo-draft（无线上 id 时刷新可恢复多页）
 *
 * 产品约定见 docs/architecture/multi-page-scenes.md §9
 */
import type { FONT } from '@ydesign/react-editor/utils/fonts';
import type { ApiResponse } from './utils/use-axios';

import * as mobx from 'mobx';
import { runInAction } from 'mobx';
import { createContext, useContext } from 'react';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { replaceGlobalFonts } from '@ydesign/react-editor/utils/fonts';
import { uploadImage, teamFontList } from './utils/api';
import axios from './utils/use-axios';

/** localStorage 多页工程草稿；线上接口就绪后仍可作离线兜底 */
const DRAFT_STORAGE_KEY = 'ydesign-demo-draft';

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
  private draftTimeout: ReturnType<typeof setTimeout> | null = null;
  private isOne: boolean = false; // 判断是否是第一次存储
  private saving = false; // 是否正在保存中（防止并发）
  private pendingSave = false; // 保存期间是否有新的变更请求
  store: StoreType;
  id = '';
  type = '';
  createEmptyPoster = false;
  name = '';
  user = {};
  skipSaving = false;
  cloudEnabled = false;
  status = 'loading'; // 'loading' or 'save' or 'has-changes' or 'saving' or 'saved'
  language = getFromStorage('ydesign-language') || navigator.language || 'en';
  designsLength = 0;

  // 保存各种路由处理
  urls = {
    editorUrl: '/design',
  };

  /** Canvas 正在被切页 / 批量补缩略图临时替换，此时不能导出文档或保存。 */
  private isCanvasTransitioning() {
    return this.store._switchingPage || this.store._hydratingThumbnails;
  }

  constructor({ store }: ProjectOptions) {
    mobx.makeAutoObservable(this);
    this.store = store;

    // 画布对象树变化 → 本地草稿 + 远程防抖保存
    store.on('change', () => {
      console.log('change ---> this.isOne ---> ', this.isOne);
      // 加载阶段不要写草稿：只在真正编辑后（status !== 'loading'）落盘
      if (this.status === 'loading') return;
      // 记住这里第一次的变化是不记录的（如果说加载数据异常，没有变化，那第一次添加文本也不会被记录，要第二次才可以）
      if (!this.isOne) {
        this.isOne = true;

        return;
      }
      console.log('this.skipSaving', this.skipSaving);
      if (this.skipSaving || this.isCanvasTransitioning()) {
        console.warn('skipSaving is true, skip save');
        return;
      }
      this.schedulePersistDraft();
      this.requestSave();
    });

    // 当外部把 status 切出 loading 时，允许第一次画布变更参与落盘
    mobx.reaction(
      () => this.status,
      status => {
        if (status !== 'loading') this.isOne = true;
      }
    );

    // 切页进行中不写；事务结束后再写完整 DesignDocument（含新的 activePageId）。
    // 不能只靠 store.on('change')：切页改 objects 是噪音，且过渡态被挡住后不会补写。
    // 另：删非当前页不走 setActivePage，需监听 pageCount。
    mobx.reaction(
      () => ({
        switching: this.store._switchingPage,
        pageCount: this.store.pages.length,
        activePageId: this.store.activePageId,
      }),
      (curr, prev) => {
        if (this.status === 'loading' || !prev) return;
        if (curr.switching) return;

        const finishedSwitch = prev.switching === true && curr.switching === false;
        const structureChanged =
          prev.pageCount !== curr.pageCount || prev.activePageId !== curr.activePageId;

        if (finishedSwitch || structureChanged) {
          this.schedulePersistDraft();
          this.requestSave();
        }
      }
    );
  }

  /**
   * 防抖调度本地草稿写入（约 800ms）。
   * 无线上 token 时也能保住多页编辑结果。
   */
  schedulePersistDraft() {
    if (this.status === 'loading') return;
    if (this.draftTimeout) return;
    this.draftTimeout = setTimeout(() => {
      this.draftTimeout = null;
      this.persistDraft();
    }, 800);
  }

  /** 立刻把 toDraftJSON() 写入 localStorage（含 thumbnail 缓存；下载 JSON 仍走 toDocumentJSON） */
  persistDraft() {
    if (this.status === 'loading') return;
    // 已有防抖定时器可能恰好撞上切页；延后到 Canvas 与 activePageId 再次一致时执行。
    if (this.isCanvasTransitioning()) {
      this.schedulePersistDraft();
      return;
    }
    try {
      const doc = this.store.toDraftJSON();
      if (doc) {
        setToStorage(DRAFT_STORAGE_KEY, JSON.stringify(doc));
      }
    } catch (error) {
      console.warn('persistDraft failed', error);
    }
  }

  /** 清空本地草稿（例如显式「新建」时可调用） */
  clearDraft() {
    setToStorage(DRAFT_STORAGE_KEY, '');
  }

  setLanguage(lang: string) {
    this.language = lang;
    setToStorage('ydesign-language', lang);
  }

  /**
   * 防抖请求远程保存（5s）。无 token 时 save() 仅写本地草稿。
   */
  requestSave() {
    if (this.status === 'loading') return;
    this.status = 'has-changes';
    if (this.saveTimeout) {
      return;
    }
    this.saveTimeout = setTimeout(() => {
      this.saveTimeout = null;
      runInAction(() => {
        // 远程保存定时器也可能撞上切页，重新防抖，不能导出过渡态 Canvas。
        if (this.isCanvasTransitioning()) {
          this.requestSave();
          return;
        }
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
   * 首次加载入口：
   * - 传入 data → 直接 loadJSON
   * - 否则按 URL 的 id/type 走 loadById；无 id 时尝试本地草稿
   */
  async firstLoad(data?: any) {
    if (data) {
      await this.store.loadJSON(data);
    } else {
      // 先获取当前url状态
      const url = new URL(window.location.href);
      const params = new URLSearchParams(url.search);
      const type = params.get('type') || ''; // 先看来源是什么
      const id = params.get('id') || ''; // 模板id
      const createEmptyPoster = params.get('createEmptyPoster') || ''; // 是否创建空的海报
      this.createEmptyPoster = createEmptyPoster === 'true';
      this.type = type;
      this.id = id;
      console.log('this.type', this.type);
      console.log('this.id', this.id);
      console.log('this.createEmptyPoster', this.createEmptyPoster);

      try {
        await this.loadById(id, type);
      } catch (error) {
        console.error('loadById error', error);
      }
    }
    runInAction(() => {
      this.status = 'save';
    });
  }

  /**
   * 按来源拉取并 loadJSON：
   * - type=me / record → 远程 content
   * - 无 id → 读 ydesign-demo-draft（多页 DesignDocument）
   */
  async loadById(id?: string, type?: string) {
    console.log('loadById ---> id ---> ', id);
    console.log('loadById ---> type ---> ', type);
    await new Promise(resolve => setTimeout(resolve, 2000)); // 模拟的
    if (id) {
      console.log('获取远程数据 ---> ', id, type);
    } else {
      // 无远程工程：优先恢复本地多页草稿
      const draft = getFromStorage(DRAFT_STORAGE_KEY);
      // console.log('draft ---> ', draft);
      if (draft) {
        try {
          await this.store.loadJSON(JSON.parse(draft));
          runInAction(() => {
            this.name = this.name || 'Untitled';
          });
          return;
        } catch (error) {
          console.warn('本地草稿加载失败，将创建空白画布', error);
        }
      }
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

  /** 保存结束：更新 status，并处理保存期间的积压请求 */
  private finishSave() {
    runInAction(() => {
      this.status = 'saved';
      this.saving = false;
      if (this.pendingSave) {
        this.pendingSave = false;
        this.requestSave();
      }
    });
  }

  /**
   * 保存入口：有 token 走远程；无 token 仅写本地草稿（ydesign-demo-draft）。
   * content 优先 toDocumentJSON（多页），封面图仍用当前页 toBlob。
   */
  async save() {
    if (this.skipSaving) {
      console.warn('skipSaving is true, skip save');
      return;
    }
    if (this.isCanvasTransitioning()) {
      this.requestSave();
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
    const storeJSONMultiple = this.store.toDocumentJSON();
    const storeJSONSingle = this.store.toJSON();
    console.log('保存的多页数据 ---> ', storeJSONMultiple);
    console.log('保存的单页数据 ---> ', storeJSONSingle);
    console.log('保存的文件名 ---> ', this.name);

    if (!this.store.token) {
      this.persistDraft();
      this.finishSave();
      return;
    }

    try {
      // 渲染封面图并上传到 COS
      const blob = await this.store.toBlob({ multiplier: 1, format: 'jpeg', quality: 0.8 });
      if (blob) {
        console.log('保存的封面图 ---> 接着处理保存到远程服务器上', blob);
      }
    } catch (error) {
      console.error('save error', error);
      const message = error instanceof Error ? error.message : String(error);
      alert(`保存失败：${message}`);
    }
    this.finishSave();
  }

  // 设置全局字体列表
  async getGlobalFont(fonts?: FONT[]) {
    if (!this.store.token) {
      console.warn('没有传入token无法远程存储数据 getGlobalFont');
      return;
    }

    if (fonts?.length) {
      replaceGlobalFonts(fonts);
      return fonts;
    } else {
      console.log('没有传入，可以去获取远程字体');
      // 获取公共字体
      // 获取当前团队字体
      const postTeam = teamFontList();
      const teamFonts = (await axios.get(postTeam.url)) as ApiResponse<
        {
          previewUrl: string;
          url: string;
          fontFamily: {
            en: string;
            zh: string;
          };
          postscriptName: string;
        }[]
      >;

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
    return [];
  }

  // 上传文件到cos，返回上传后的url
  async uploadFileToCos(file: Blob): Promise<{ url: string; width: number; height: number }> {
    const uploadFile = file instanceof File ? file : new File([file], 'upload.png', { type: file.type || 'image/png' });
    const post = uploadImage();
    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('isTemporary', 'true');
    const res = (await axios.post(post.url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })) as ApiResponse<{ url: string; width: number; height: number }>;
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
