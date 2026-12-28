import { createRoot } from 'react-dom/client';

import { createStore } from '@ydesign/react-editor/model/store';

import App from './App';
import { createInitialDocument, createProject, ProjectContext } from './project';

const store = createStore({
  key: 'YOUR_LICENSE_KEY',
  document: createInitialDocument(new URLSearchParams(window.location.search)),
});

const project = createProject({ store });

createRoot(document.getElementById('root')).render(
  <ProjectContext.Provider value={project}>
    <App store={store} />
  </ProjectContext.Provider>,
);
