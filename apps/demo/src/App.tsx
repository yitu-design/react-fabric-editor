import { Toolbar } from '@ydesign/react-editor/toolbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap, replaceGlobalFonts } from '@ydesign/react-editor';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { useProject } from '@ydesign/react-editor/project';
import { useEffect } from 'react';

// 需要引入样式文件
import '@ydesign/react-editor/style.css';

import mockData from './mock.json';

function App({ store }: { store: StoreType }) {
  const project = useProject();

  useEffect(() => {
    // 加载模板数据
    project.firstLoad(mockData);
    // 加载全局字体（直接使用从主入口导入的 replaceGlobalFonts）
    replaceGlobalFonts([
      {
        name: '素材集市酷方体',
        fontFamily: 'sucaijishi-kft',
        url: '//static.taishan.qq.com/editor/font_new/sucaijishi-kft_mini.woff2',
        img: '//static.taishan.qq.com/editor/material/a36fba1a-d80d-4069-880d-21544b6fe177.png',
      },
    ]);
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
