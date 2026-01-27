import { Toolbar } from '@ydesign/react-editor/toolbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { useProject } from '@ydesign/react-editor/project';
import { useEffect } from 'react';

// 需要引入样式文件
import '@ydesign/react-editor/style.css';

import mockData from './mock.json';
// console.log('mockData ---> ', mockData);

function App({ store }: { store: StoreType }) {
  const project = useProject();

  useEffect(() => {
    project.firstLoad(mockData);
  }, []);
  return (
    <div style={{ height: '100vh', width: '100vw' }}>
      <DesignEditorContainer className="design-app-container">
        <SidePanelWrap>
          <SidePanel store={store} defaultSection="" />
        </SidePanelWrap>
        <WorkspaceWrap>
          <Toolbar store={store} downloadButtonEnabled={true} />
          <Workspace store={store} />
          <ZoomButtons store={store} />
        </WorkspaceWrap>
      </DesignEditorContainer>
    </div>
  );
}

export default App;
