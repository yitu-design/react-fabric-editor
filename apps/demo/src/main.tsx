// import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client';
import createStore from '@ydesign/react-editor/model/store';
import { createProject, ProjectContext } from '@ydesign/react-editor/project';

import App from './App.tsx';

// 正式环境的token
const token =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzZXNzaW9uSWQiOiI5OTZlZjBhNC1hODE5LTQyOTItOTVlOC03NDVhZjQ0MzgzZjAiLCJ1c2VybmFtZSI6IjRkOTM3NGZhLTBmNmUtNGY5NC04MzU1LWRlYTY2NDhkMzM0MyIsInN1YiI6IjQ2MDIwMDEyM0BxcS5jb20iLCJvcmdhbml6YXRpb25JZHMiOlsiY2ExODk3ZTMtNDFkMS00OTRiLWI2NTktNmE0NjFmZmRiZTRjIl0sImlzUGFzc3dvcmRMb2dpbiI6dHJ1ZSwiaWF0IjoxNzczNzUwNjA4LCJleHAiOjE3NzQzNTU0MDh9.o-mmvHgPKKbDhhDR6Ll8YINlZKc_GmVr-Eym2NAdSHk';
const store = createStore({
  key: 'nFA5H9elEytDyPyvKL7T',
  token: token,
  workspaceId: 'ca1897e3-41d1-494b-b659-6a461ffdbe4c',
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
