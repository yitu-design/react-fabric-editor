import { createRoot } from 'react-dom/client';

import { createStore } from '@ydesign/react-editor/model/store';

import App from './App';
import { createInitialDocument, createProject, ProjectContext } from './project';

/**
 * 创建编辑器 store
 *
 * key：你的 YDesign License Key（本地开发可先用占位符）
 * 云端保存与团队字体鉴权请在 src/utils/use-axios.ts 的 getAccessToken 中接入
 */
const store = createStore({
  key: 'YOUR_LICENSE_KEY',
  document: createInitialDocument(new URLSearchParams(window.location.search)),
});

// project 负责数据加载 / 自动保存 / 字体加载等业务逻辑
const project = createProject({ store });

createRoot(document.getElementById('root')!).render(
  <ProjectContext.Provider value={project}>
    <App store={store} />
  </ProjectContext.Provider>,
);
