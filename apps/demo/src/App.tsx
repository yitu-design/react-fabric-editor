import { Toolbar } from '@ydesign/editor/toolbar';
import { SidePanel } from '@ydesign/editor/side-panel';
import { Workspace } from '@ydesign/editor/canvas/workspace';

function App() {
  return (
    <>
      <SidePanel />
      <Toolbar />
      <div style={{ width: '100%', height: '80vh', display: 'flex', flexDirection: 'column' }}>
        <Workspace />
      </div>
    </>
  );
}

export default App;
