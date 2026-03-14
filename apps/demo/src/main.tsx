// import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client';
import createStore from '@ydesign/react-editor/model/store';
import { createProject, ProjectContext } from '@ydesign/react-editor/project';

import App from './App.tsx';

// 正式环境的token
const token =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzZXNzaW9uSWQiOiI2NzQyMjJmZi1kZTYzLTRiMWEtYTUyMy00ZjU4YjdkNTgwM2QiLCJ1c2VybmFtZSI6ImI4YTdjNWU1LWM3ZTUtNDViYi05MzFkLWFmNWU1NGE3YzczZSIsInN1YiI6IjQ2MDIwMDEyM0BxcS5jb20iLCJvcmdhbml6YXRpb25JZHMiOlsiNWU3ODQ0NDctNmFhNS00Y2JmLThkNjctMGI5MjE1ZTdjN2JlIl0sImlzUGFzc3dvcmRMb2dpbiI6dHJ1ZSwiaWF0IjoxNzczNDk5MzQ4LCJleHAiOjE3NzQxMDQxNDh9.C9JAdTMhtZ8K9ZAWnnQhc-D19q7HlEDE50qCgk9LRfA';
const store = createStore({
  key: 'nFA5H9elEytDyPyvKL7T',
  token: token,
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
