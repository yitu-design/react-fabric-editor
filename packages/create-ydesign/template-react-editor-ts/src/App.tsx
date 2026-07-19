import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';

import { useProject } from './project';
import { Topbar } from './topbar/topbar';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { RulerButton } from '@ydesign/react-editor/toolbar/ruler-button';
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { setTranslations } from '@ydesign/react-editor/config';
import { translate } from '@ydesign/react-editor/utils/l10n';
import { ThemeSwitcher } from '@ydesign/react-editor/theme';
import { Spinner } from '@ydesign/react-editor/components/ui/spinner';
import { Toaster } from '@ydesign/react-editor/components/ui/sonner';

import '@ydesign/react-editor/style.css';

import zhCh from './translations/zh-ch.json';
import enUs from './translations/en.json';

function App({ store }: { store: StoreType }) {
  const project = useProject();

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
      project.getGlobalFont();
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (project.language.startsWith('zh')) {
      setTranslations(zhCh, { validate: true });
    } else {
      setTranslations(enUs, { validate: true });
    }
  }, [project.language]);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--background)',
      }}
    >
      <div
        style={{
          background: 'var(--card)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'flex-start',
          padding: '10px 15px',
        }}
      >
        <ThemeSwitcher />
      </div>
      <Topbar store={store} />
      <div style={{ height: 'calc(100% - 120px)', width: '100vw' }}>
        <DesignEditorContainer className="design-app-container">
          <SidePanelWrap>
            <SidePanel store={store} defaultSection="templates" />
          </SidePanelWrap>
          <WorkspaceWrap>
            <Toolbar store={store} downloadButtonEnabled />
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
          <div className="flex items-center gap-2 text-white">
            <Spinner className="size-5" />
            <span>{translate('topbar.statusLoading')}</span>
          </div>
        </div>
      )}
      <Toaster richColors position="top-center" />
    </div>
  );
}

export default observer(App);
