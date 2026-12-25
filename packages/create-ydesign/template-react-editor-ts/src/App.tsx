import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';

import { useProject, type ProjectType } from './project';
import { Topbar } from './topbar/topbar';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { RulerButton } from '@ydesign/react-editor/toolbar/ruler-button';
import { PagesTimeline } from '@ydesign/react-editor/pages-timeline';
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { setTranslations } from '@ydesign/react-editor/config';
import { translate } from '@ydesign/react-editor/utils/l10n';
import { ThemeSwitcher } from '@ydesign/react-editor/theme';
import { Spinner } from '@ydesign/react-editor/components/ui/spinner';
import { Toaster } from '@ydesign/react-editor/components/ui/sonner';

import '@ydesign/react-editor/ui.css';

import zhCh from './translations/zh-ch.json';
import enUs from './translations/en.json';

// 单独订阅保存状态，状态切换时不重渲染整个编辑器
const LoadingOverlay = observer(({ project }: { project: ProjectType }) => {
  if (project.status !== 'loading') return null;
  return (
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
  );
});

function App({ store }: { store: StoreType }) {
  const project = useProject();

  useEffect(() => {
    void project.firstLoad();
    void project.getGlobalFont();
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
            <PagesTimeline store={store} />
          </WorkspaceWrap>
        </DesignEditorContainer>
      </div>

      <LoadingOverlay project={project} />
      <Toaster richColors position="top-center" />
    </div>
  );
}

export default observer(App);
