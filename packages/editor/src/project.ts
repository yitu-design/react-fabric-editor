/**
 * 默认的项目配置
 * 这属于业务管理的公共代码，每个业务都可以自定义这一块
 */
import * as mobx from 'mobx';
import { createContext, useContext } from 'react';
import { StoreType } from './model/store';
import { FONT, replaceGlobalFonts } from '@/utils/fonts';

interface ProjectOptions {
  store: StoreType;
}

class Project {
  store: StoreType;
  status = 'saved'; // or 'has-changes' or 'saving' or 'loading'
  name = '';
  id = '';
  user = {};
  skipSaving = false;
  cloudEnabled = false;
  constructor({ store }: ProjectOptions) {
    mobx.makeAutoObservable(this);
    this.store = store;
  }
  // 加载数据
  async firstLoad(data?: any) {
    this.store.loadJSON(data);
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
