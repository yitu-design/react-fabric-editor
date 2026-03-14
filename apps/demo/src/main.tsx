// import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client';
import createStore from '@ydesign/react-editor/model/store';
import { createProject, ProjectContext } from '@ydesign/react-editor/project';

import App from './App.tsx';

const store = createStore({
  key: 'nFA5H9elEytDyPyvKL7T',
  token:
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzZXNzaW9uSWQiOiJlOTJlMTIzYy0zYWUwLTQzZWYtODkyYy1lMDBlNTYwODYzMGYiLCJ1c2VybmFtZSI6IjJkNWE1ZDgzLWFhZWQtNGZkNC1hNTNiLWUyZTNmYmYyNTk0MCIsInN1YiI6IjQ2MDIwMDEyM0BxcS5jb20iLCJvcmdhbml6YXRpb25JZHMiOlsiMjVjODRhMTAtMzJkMS00N2VmLWIwNjQtYjAxN2E3ZmNhNDk2Il0sImlzUGFzc3dvcmRMb2dpbiI6dHJ1ZSwiaWF0IjoxNzczNDcxNzk5LCJleHAiOjE3NzQwNzY1OTl9.eMHsMrj-q0rKil8ukxgryu2wNwEdsZ8wPqzVF2KG5WQ',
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
