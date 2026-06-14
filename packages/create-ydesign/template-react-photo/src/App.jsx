import { useEffect } from 'react';

import { App as AntdApp, ConfigProvider } from 'antd';

import { Toolbar } from '@ydesign/react-editor/toolbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import createStore from '@ydesign/react-editor/model/store';

// 编辑器样式（必须引入）
import '@ydesign/react-editor/style.css';

/**
 * 创建编辑器 store
 *
 * key：你的 YDesign License Key（本地开发可先用占位符）
 */
const store = createStore({
  key: 'YOUR_LICENSE_KEY',
});

/**
 * 图片编辑器模式
 *
 * 侧边栏只保留与图片相关的能力：上传、图片素材、背景。
 * 选中图片后，工具栏会自动出现裁剪 / 蒙版 / 滤镜等图片处理操作。
 */
function App() {
  // 初始化画布
  useEffect(() => {
    store.setSize({ width: 1080, height: 1080 });
    store.setUnit({ unit: 'px', dpi: 72 });
    store.setBackgroundColor('#ffffff', false);
    store.editor?.historyHandler.init();
  }, []);

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#2253eb',
          colorLink: '#2253eb',
        },
      }}
    >
      <AntdApp>
        <div style={{ height: '100vh', width: '100vw' }}>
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
      </AntdApp>
    </ConfigProvider>
  );
}

export default App;
