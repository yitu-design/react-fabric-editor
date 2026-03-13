/**
 * 默认的项目配置
 * 这属于业务管理的公共代码，每个业务都可以自定义这一块
 */
import * as mobx from 'mobx';
import { createContext, useContext } from 'react';
import { StoreType } from './model/store';
import { replaceGlobalFonts } from '@/utils/fonts';
import type { FONT } from '@/utils/fonts';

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
  store: StoreType;
  id = '';
  name = '';
  user = {};
  skipSaving = false;
  cloudEnabled = false;
  status = 'saved'; // or 'has-changes' or 'saving' or 'loading'
  language = getFromStorage('ydesign-language') || navigator.language || 'en';
  designsLength = 0;
  private saveTimeout: ReturnType<typeof setTimeout> | null = null;
  // 保存各种路由处理
  urls = {
    editorUrl: '/design',
  };

  constructor({ store }: ProjectOptions) {
    mobx.makeAutoObservable(this);
    this.store = store;

    store.on('change', () => {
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

  // 加载数据
  async firstLoad(data?: any) {
    this.store.loadJSON(data);
  }

  async loadById(id: string) {
    console.log('loadById', id);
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

  async save() {
    console.log('有变化');
  }

  // 设置全局字体列表
  async getGlobalFont(fonts?: FONT[]) {
    if (fonts?.length) {
      replaceGlobalFonts(fonts);
      return fonts;
    }
    return [];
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
