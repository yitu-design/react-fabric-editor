import { Toolbar } from '@ydesign/editor/toolbar';
import { SidePanel } from '@ydesign/editor/side-panel';
import { Workspace } from '@ydesign/editor/canvas/workspace';

function App() {
  return (
    <>
      <SidePanel />
      <Toolbar />
      <Workspace />
    </>
  );
}

export default App;
