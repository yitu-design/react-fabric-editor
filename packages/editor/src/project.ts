// 默认的项目配置
import * as mobx from 'mobx';
import { createContext, useContext } from 'react';
import { StoreType } from './model/store';

interface ProjectOptions {
  store: StoreType;
}

class Project {
  public store: StoreType;
  constructor({ store }: ProjectOptions) {
    mobx.makeAutoObservable(this);
    this.store = store;
  }
  // 加载数据
  async firstLoad(data?: any) {
    this.store.loadJSON(data);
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
export default createProject;
