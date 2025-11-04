import { Toolbar } from '@ydesign/react-editor/toolbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';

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
