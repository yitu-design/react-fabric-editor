import { useEffect } from 'react';

import { DesignEditorContainer, WorkspaceWrap } from '@ydesign/react-editor';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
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
 * 最小可运行编辑器
 *
 * 只包含工具栏、画布和缩放按钮，适合作为快速接入的起点。
 * 如需顶栏 / 侧边栏 / 多语言 / 主题切换，请使用 react-editor 完整模板。
 */
function App() {
  // 初始化一块空白画布
  useEffect(() => {
    store.setSize({ width: 1080, height: 1080 });
    store.setUnit({ unit: 'px', dpi: 72 });
    store.setBackgroundColor('#ffffff', false);
    store.editor?.historyHandler.init();
  }, []);

  return (
    <div style={{ height: '100vh', width: '100vw', background: 'var(--background)' }}>
      <DesignEditorContainer className="design-app-container">
        <WorkspaceWrap>
          <Toolbar store={store} downloadButtonEnabled />
          <Workspace store={store} />
          <ZoomButtons store={store} />
        </WorkspaceWrap>
      </DesignEditorContainer>
    </div>
  );
}

export default App;
