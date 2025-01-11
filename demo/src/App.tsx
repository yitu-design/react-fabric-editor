// import React from 'react';
import { TdesignEditorContainer, SidePanelWrap, WorkspaceWrap } from 'tdesign-editor';
import { SidePanel } from 'tdesign-editor/lib/side-panel';
import { Workspace } from 'tdesign-editor/lib/canvas/workspace';
import { createStore } from 'tdesign-editor/lib/model/store';
import { Toolbar } from 'tdesign-editor/lib/toolbar/toolbar';
import { ZoomButtons } from 'tdesign-editor/lib/toolbar/zoom-buttons';

// import Topbar from 'tdesign-editor/lib/topbar/topbar'; 11
import { createProject, ProjectContext } from 'tdesign-editor/lib/project';

import 'tdesign-editor/lib/tdesign-editor.css';

function App() {
  const store = createStore({ key: 'YfyjzbKDIRtvhiaehanr' });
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
