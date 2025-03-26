// import React from 'react';
import { TdesignEditorContainer, SidePanelWrap, WorkspaceWrap } from 'tdesign-editor';
import { SidePanel } from 'tdesign-editor/lib/side-panel';
import { Workspace } from 'tdesign-editor/lib/canvas/workspace';
import { createStore } from 'tdesign-editor/lib/model/store';
import { Toolbar } from 'tdesign-editor/lib/toolbar/toolbar';
import { ZoomButtons } from 'tdesign-editor/lib/toolbar/zoom-buttons';

// import Topbar from './topbar/topbar';
import { createProject, ProjectContext } from './project';

import '@blueprintjs/core/lib/css/blueprint.css';
import 'tdesign-editor/lib/tdesign-editor.css';

function App() {
  const store = createStore({ key: '' });
  const project = createProject({ store });

  return (
    <ProjectContext.Provider value={project}>
      <div
        style={{
          width: '100vw',
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* 业务组件 */}
        {/* <Topbar store={store}></Topbar> */}
        <div style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}>
          <TdesignEditorContainer>
            <SidePanelWrap>
              <SidePanel store={store} />
            </SidePanelWrap>
            <WorkspaceWrap>
              <Toolbar store={store} downloadButtonEnabled />
              <Workspace store={store} />
              <ZoomButtons store={store}></ZoomButtons>
            </WorkspaceWrap>
          </TdesignEditorContainer>
        </div>
      </div>
    </ProjectContext.Provider>
  );
}

export default App;
