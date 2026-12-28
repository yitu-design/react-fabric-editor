import { createRoot } from 'react-dom/client';
import { createStore } from '@ydesign/react-editor/model/store';
import App from './App.tsx';
import { createProject, ProjectContext } from './project';
import { createPoster } from './poster';

import '@ydesign/react-editor/ui.css';
import './styles/globals.css';

const params = new URLSearchParams(window.location.search);
const poster = params.get('createEmptyPoster') === 'true' ? createPoster(params) : undefined;
const store = createStore({ key: 'nFA5H9elEytDyPyvKL7T', document: poster });
const project = createProject({ store });

const root = createRoot(document.getElementById('root')!);
root.render(
  <ProjectContext.Provider value={project}>
    <App store={store} params={params} />
  </ProjectContext.Provider>
);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    root.unmount();
    project.dispose();
    void store.editor.destroy();
  });
}
