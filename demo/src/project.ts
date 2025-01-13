import { createContext, useContext } from 'react';
import * as mobx from 'mobx';
import { StoreType } from 'tdesign-editor/lib/model/store';

export const ProjectContext = createContext({});

export const useProject = () => useContext(ProjectContext);

class Project {
  private store: StoreType;
  constructor({ store }: { store: StoreType }) {
    mobx.makeAutoObservable(this);
    this.store = store;
    store.on('change', (e) => {
      console.log('数据有变化', e);
    });
  }
  async createNewDesign() {}
}

export type ProjectType = keyof Project;

export const createProject = ({ store }: { store: StoreType }) => new Project({ store });
export default createProject;
