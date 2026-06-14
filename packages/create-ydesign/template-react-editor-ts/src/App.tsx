import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { App as AntdApp, ConfigProvider, theme, Spin } from 'antd';

import { Topbar } from '@ydesign/react-editor/topbar';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { RulerButton } from '@ydesign/react-editor/toolbar/ruler-button';
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { useProject } from '@ydesign/react-editor/project';
import { setTranslations } from '@ydesign/react-editor/config';
import { translate } from '@ydesign/react-editor/utils/l10n';

// 编辑器样式（必须引入）
import '@ydesign/react-editor/style.css';

// 多语言包
import zhCh from './translations/zh-ch.json';
import enUs from './translations/en.json';

/** 跟随系统切换暗色 / 亮色主题 */
function usePrefersDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setDark(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return dark;
}

function App({ store }: { store: StoreType }) {
  const project = useProject();
  const dark = usePrefersDark();

  // 初始化一块空白画布
  useEffect(() => {
    const init = async () => {
      store.setSize({ width: 1080, height: 1080 });
      store.setUnit({ unit: 'px', dpi: 72 });
      store.setBackgroundColor('#ffffff', false);

      await store.addElement(
        {
          type: 'textbox',
          fontFamily: 'Roboto',
          text: '双击编辑文字',
          left: 340,
          top: 500,
          width: 400,
          fontSize: 64,
          splitByGrapheme: true,
        },
        false,
      );

      store.editor?.objectsHandler.updateContextObjects();
      store.editor?.historyHandler.init();
      project.status = 'save';

      // 加载全局字体（如配置了后端则会拉取团队字体）
      project.getGlobalFont();
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 根据语言加载翻译
  useEffect(() => {
    if (project.language.startsWith('zh')) {
      setTranslations(zhCh, { validate: true });
    } else {
      setTranslations(enUs, { validate: true });
    }
  }, [project.language]);

  return (
    <ConfigProvider
      theme={{
        algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: '#2253eb',
          colorLink: '#2253eb',
        },
      }}
    >
      <AntdApp>
        <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column' }}>
          <Topbar store={store} />
          <div style={{ height: 'calc(100% - 55px)', width: '100vw' }}>
            <DesignEditorContainer className="design-app-container">
              <SidePanelWrap>
                <SidePanel store={store} defaultSection="templates" />
              </SidePanelWrap>
              <WorkspaceWrap>
                <Toolbar store={store} />
                <Workspace store={store} />
                <ZoomButtons store={store} />
                <RulerButton store={store} />
              </WorkspaceWrap>
            </DesignEditorContainer>
          </div>

          {project.status === 'loading' && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(0,0,0,0.5)',
                zIndex: 1000,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Spin description={translate('topbar.statusLoading')} />
            </div>
          )}
        </div>
      </AntdApp>
    </ConfigProvider>
  );
}

export default observer(App);
