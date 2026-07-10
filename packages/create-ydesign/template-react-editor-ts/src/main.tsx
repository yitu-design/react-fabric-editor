import { createRoot } from 'react-dom/client';

import createStore from '@ydesign/react-editor/model/store';

import App from './App';
import { createProject, ProjectContext } from './project';
import { setupBusinessApi } from './setup-business';

/**
 * 创建编辑器 store
 *
 * key：你的 YDesign License Key（本地开发可先用占位符）
 * token / workspaceId：如需开启云端保存，填入后端下发的鉴权信息
 */
const store = createStore({
  key: 'YOUR_LICENSE_KEY',
  // token: 'YOUR_TOKEN',
  // workspaceId: 'YOUR_WORKSPACE_ID',
});

// project 负责数据加载 / 自动保存 / 字体加载等业务逻辑
const project = createProject({ store });
setupBusinessApi();

createRoot(document.getElementById('root')!).render(
  <ProjectContext.Provider value={project}>
    <App store={store} />
  </ProjectContext.Provider>,
);
