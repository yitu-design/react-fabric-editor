import { Toolbar } from '@ydesign/react-editor/toolbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import { createStore } from '@ydesign/react-editor/model/store';

import '@ydesign/react-editor/ui.css';

const store = createStore({
  key: 'YOUR_LICENSE_KEY',
  width: 1080,
  height: 1080,
});

function App() {
  return (
    <div style={{ height: '100vh', width: '100vw', background: 'var(--background)' }}>
      <DesignEditorContainer className="design-app-container">
        <SidePanelWrap>
          <SidePanel store={store} sections={['upload', 'photos', 'background']} defaultSection="upload" />
        </SidePanelWrap>
        <WorkspaceWrap>
          <Toolbar store={store} />
          <Workspace store={store} />
          <ZoomButtons store={store} />
        </WorkspaceWrap>
      </DesignEditorContainer>
    </div>
  );
}

export default App;
