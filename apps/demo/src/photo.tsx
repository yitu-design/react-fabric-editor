// 图片编辑模式
import { DesignEditorContainer, WorkspaceWrap } from '@ydesign/react-editor';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import createStore from '@ydesign/react-editor/model/store';
const store = createStore({
  key: 'nFA5H9elEytDyPyvKL7T',
  //   token: token_dev,
  //   workspaceId: workspaceId_dev,
});
function Photo() {
  return (
    <div style={{ height: '100vh', width: '100vw' }}>
      <DesignEditorContainer className="design-app-container">
        <WorkspaceWrap>
          <Toolbar store={store} />
          <Workspace store={store} />
          <ZoomButtons store={store} />
        </WorkspaceWrap>
      </DesignEditorContainer>
    </div>
  );
}

export default Photo;
