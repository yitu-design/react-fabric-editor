import { createRoot } from 'react-dom/client';
import { createStore } from '@ydesign/react-editor-lab/model/store';
import { Pages, SidePanel, Toolbar, Workspace, ZoomButtons } from '@ydesign/react-editor-lab';
import '@ydesign/react-editor-lab/style.css';
import { Inspector } from './Inspector';
import { Topbar } from './Topbar';
import { poster } from './poster';
import './demo.css';

const store = createStore({ document: poster });
const root = createRoot(document.getElementById('root')!);
root.render(
  <>
    <Topbar store={store} />
    <main>
      <SidePanel store={store} />
      <div className="stage">
        <Toolbar store={store} />
        <Workspace store={store} />
        <footer>
          <Pages store={store} />
          <ZoomButtons store={store} />
        </footer>
      </div>
      <Inspector store={store} />
    </main>
  </>
);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    root.unmount();
    void store.destroy();
  });
}
