/**
 * 默认的项目配置
 * 这属于业务管理的公共代码，每个业务都可以自定义这一块
 */
import type { FONT } from '@/utils/fonts';
import type { ApiResponse } from '@/utils/use-axios';

import * as mobx from 'mobx';
import { createContext, useContext } from 'react';
import { StoreType } from './model/store';
import { replaceGlobalFonts } from '@/utils/fonts';
import { resourcesDetail, recordDetail, uploadImage, updateRecord } from '@/utils/api';
import axios from '@/utils/use-axios';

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
  private isOne: boolean = false; // 判断是否是第一次存储
  store: StoreType;
  id = '';
  type = '';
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

  constructor({ store }: ProjectOptions) {
    mobx.makeAutoObservable(this);
    this.store = store;

    store.on('change', () => {
      // 记住这里第一次的变化是不记录的（如果说加载数据异常，没有变化，那第一次添加文本也不会被记录，要第二次才可以）
      if (!this.isOne) {
        this.isOne = true;

        return;
      }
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
      // skip autosave if no project opened
      this.save();
    }, 5000);
  }

  /**
   * 加载数据
   * @param data JSON数据
   */
  async firstLoad(data?: any) {
    if (data) {
      await this.store.loadJSON(data);
      this.status = 'save';
    } else {
      // 先获取当前url状态
      const url = new URL(window.location.href);
      const params = new URLSearchParams(url.search);
      const type = params.get('type') || ''; // 先看来源是什么
      const id = params.get('id') || ''; // 模板id
      this.type = type;
      this.id = id;

      try {
        await this.loadById(id, type);
      } catch (error) {
        console.error('loadById error', error);
      } finally {
        this.status = 'save';
      }
    }
  }

  /**
   * 加载远程数据
   * @param id 模板id
   * @param type 来源类型
   * @returns
   */
  async loadById(id?: string, type?: string) {
    await new Promise(resolve => setTimeout(resolve, 2000)); // 模拟的
    if (id) {
      // 个人资产
      if (type === 'me') {
        const post = resourcesDetail(id);
        const res = (await axios.post(post.url, post.data)) as unknown as ApiResponse<{ content: any; name: string }>;
        const { content, name } = res.result;
        this.name = name;
        await this.store.loadJSON(content);
        return;
      }

      // 作图记录
      if (type === 'record') {
        const post = recordDetail(id);
        const res = (await axios.get(post.url)) as unknown as ApiResponse<{ content: any; name: string }>;
        const { content, name } = res.result;
        this.name = name;
        await this.store.loadJSON(content);
        return;
      }

      console.log('没有匹配到的来源');
    } else {
      console.log('没有id无法获取远程数据');
    }
  }

  updateUrlWithProjectId() {
    if (!this.id || this.id === 'local') {
      window.history.replaceState({}, '', `/`);
      return;
    }
    let url = new URL(window.location.href);
    let params = new URLSearchParams(url.search);
    params.set('id', this.id);
    window.history.replaceState({}, '', `/design/${this.id}`);
  }

  /**
   * 保存数据
   * - 保存到线上
   */
  async save() {
    this.status = 'saving';
    const storeJSON = this.store.toJSON();
    console.log('保存的数据 ---> ', storeJSON);
    console.log('保存的文件名 ---> ', this.name);

    try {
      // 渲染封面图并上传到 COS
      const blob = await this.store.toBlob();
      if (blob) {
        const { url, width, height } = await this.uploadFileToCos(blob);
        // 是否作图记录
        if (this.type === 'record') {
          const post = updateRecord(this.id, {
            thumbnailUrl: url,
            width,
            height,
            content: { ...storeJSON, ...{ width, height, thumb: url } },
            name: this.name,
          });
          await axios.patch(post.url, post.data);
        }
      }
    } catch (error) {
      console.error('save error', error);
      alert('保存失败，请重试');
    }
    this.status = 'saved';
  }

  // 设置全局字体列表
  async getGlobalFont(fonts?: FONT[]) {
    if (fonts?.length) {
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
