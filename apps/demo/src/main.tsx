// import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client';
import createStore from '@ydesign/react-editor/model/store';
import { createProject, ProjectContext } from '@ydesign/react-editor/project';

import App from './App.tsx';

// 正式环境的token
const token =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzZXNzaW9uSWQiOiI4MWQ3ODU1ZC0zOWU5LTQ0YWMtOWRjNS0zYzkzNWIyNWZlY2EiLCJ1c2VybmFtZSI6Ijk3OTAwMzUzLTA0OGYtNDc5Mi05MWJkLWJkY2QyZDc1MWQzYiIsInN1YiI6IjQ2MDIwMDEyM0BxcS5jb20iLCJvcmdhbml6YXRpb25JZHMiOlsiOTBkOWUxMmEtZWRhYS00NDdiLTlhYzItNmZkZDdlYzYzOTdjIl0sImlzUGFzc3dvcmRMb2dpbiI6dHJ1ZSwiaWF0IjoxNzczOTIzMDk2LCJleHAiOjE3NzQ1Mjc4OTZ9.yqFMS-0lnuJjRqS9pl2KH8-Gc6bCcgDPyeZorQbRlSQ';
const store = createStore({
  key: 'nFA5H9elEytDyPyvKL7T',
  token: token,
  workspaceId: '90d9e12a-edaa-447b-9ac2-6fdd7ec6397c',
});
const project = createProject({ store });

const getParams = () => {
  const url = new URL(window.location.href);
  const params = new URLSearchParams(url.search);

  return {
    width: params.get('width'),
    height: params.get('height'),
    createEmptyPoster: params.get('createEmptyPoster') === 'true',
    createInfo: params.get('createInfo'),
    unit: params.get('unit'),
    open: params.get('open'),
  };
};

const params = getParams();
export type ParamsType = ReturnType<typeof getParams>;

createRoot(document.getElementById('root')!).render(
  <ProjectContext.Provider value={project}>
    <App store={store} params={params} />
  </ProjectContext.Provider>
);
