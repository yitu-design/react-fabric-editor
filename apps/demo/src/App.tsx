import { Toolbar } from '@ydesign/react-editor/toolbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';

function App({ store }: { store: StoreType }) {
  return (
    <div style={{ height: '100vh', width: '100vw' }}>
      <DesignEditorContainer>
        <SidePanelWrap>
          <SidePanel />
        </SidePanelWrap>
        <WorkspaceWrap>
          <Toolbar store={store} />
          <Workspace store={store} />
        </WorkspaceWrap>
      </DesignEditorContainer>
    </div>
  );
}

export default App;
