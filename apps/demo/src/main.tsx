// import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client';
import createStore from '@ydesign/react-editor/model/store';
import { createProject, ProjectContext } from '@ydesign/react-editor/project';

import App from './App.tsx';

const store = createStore({ key: 'nFA5H9elEytDyPyvKL7T' });
const project = createProject({ store });

createRoot(document.getElementById('root')!).render(
  <ProjectContext.Provider value={project}>
    <App store={store} />
  </ProjectContext.Provider>
);
