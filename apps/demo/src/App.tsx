import { Toolbar } from '@ydesign/react-editor/toolbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { RulerButton } from '@ydesign/react-editor/toolbar/ruler-button';
import { PagesTimeline } from '@ydesign/react-editor/pages-timeline';
import { useProject, type ProjectType } from './project';
import { Topbar } from './topbar/topbar';
import { setTranslations } from '@ydesign/react-editor/config';
import { ThemeSwitcher } from '@ydesign/react-editor/theme';
import { Spinner } from '@ydesign/react-editor/components/ui/spinner';
import { toast, Toaster } from '@ydesign/react-editor/components/ui/sonner';

import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { translate } from '@ydesign/react-editor/utils/l10n';

// 样式在 main.tsx 引入（react-editor + demo Tailwind）
// 语言包
import zhCh from './translations/zh-ch.json';
import enUs from './translations/en.json';

import { resolveSections } from './sections';
import { toolbarComponents } from './custom-toolbar';

/** 单独订阅保存状态，状态切换时不重渲染整个编辑器。 */
const LoadingOverlay = observer(({ project }: { project: ProjectType }) => {
  if (project.status !== 'loading') return null;
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0,0,0,0.5)',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          color: 'white',
        }}
      >
        <div className="flex items-center gap-2">
          <Spinner className="size-5" />
          <span>{translate('topbar.statusLoading')}</span>
        </div>
      </div>
    </div>
  );
});

function App({ store, params }: { store: StoreType; params: URLSearchParams }) {
  const project = useProject();

  useEffect(() => {
    void project.firstLoad().catch(error => {
      console.error('工程加载失败', error);
      toast.error('无法加载设计，请确认文档为 v2 格式');
    });
    void project.getGlobalFont().catch(error => console.warn('字体目录加载失败', error));
    const flush = () => {
      if (project.status === 'has-changes' || project.status === 'saving') project.persistDraft();
    };
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, [project]);

  useEffect(() => {
    if (project.language.startsWith('zh')) {
      setTranslations(zhCh, { validate: true });
    }
    if (project.language.startsWith('en')) {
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
      {/* 演示用主题切换器：明暗 + 11 个主色预设。固定到右上角，仅在 demo 中出现。 */}

      <div
        style={{
          background: 'var(--popover)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'flex-start',
          padding: '10px 15px',
        }}
      >
        <ThemeSwitcher />
      </div>
      <Topbar store={store} logo={null} />
      <div style={{ height: 'calc(100% - 116px)', width: '100vw' }}>
        <DesignEditorContainer className="design-app-container">
          <SidePanelWrap>
            <SidePanel store={store} defaultSection={params.get('defaultSection') || 'templates'} sections={resolveSections(params.get('sections') ?? undefined)} />
          </SidePanelWrap>
          <WorkspaceWrap>
            <Toolbar store={store} downloadButtonEnabled components={toolbarComponents} />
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
