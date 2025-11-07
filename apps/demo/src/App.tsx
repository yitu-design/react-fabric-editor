import { Toolbar } from '@ydesign/react-editor/toolbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import type { StoreType } from '@ydesign/react-editor/model/store';
function App({ store }: { store: StoreType }) {
  // console.log('store ---> App', store);
  return (
    <>
      <SidePanel />
      <Toolbar store={store} />
      <div style={{ width: '100%', height: '80vh', display: 'flex', flexDirection: 'column' }}>
        <Workspace store={store} />
      </div>
    </>
  );
}

export default App;
