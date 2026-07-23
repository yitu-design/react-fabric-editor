import { useEffect, useMemo, useState } from 'react';
import { observer } from 'mobx-react-lite';

import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import { SidePanel, DEFAULT_SECTIONS } from '@ydesign/react-editor/side-panel';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { RulerButton } from '@ydesign/react-editor/toolbar/ruler-button';
import { Pages } from '@ydesign/react-editor/pages';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { Button } from '@ydesign/react-editor/components/ui/button';

import { attachIframeBridge } from './bridge';
import type { StudioQueryParams } from './iframe-bridge';

type AppProps = {
  store: StoreType;
  params: StudioQueryParams;
};

function App({ store, params }: AppProps) {
  const [ready, setReady] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const hideSidePanel = params.sections === false;
  const sections = useMemo(() => {
    if (params.sections === false || !params.sections) return undefined;
    return params.sections;
  }, [params.sections]);

  const bridge = useMemo(() => attachIframeBridge(store), [store]);

  useEffect(() => {
    return () => bridge.dispose();
  }, [bridge]);

  useEffect(() => {
    let cancelled = false;

    const boot = async () => {
      store.setSize({ width: params.width, height: params.height });
      store.setUnit({ unit: 'px', dpi: 72 });
      store.setBackgroundColor('#ffffff', false);

      if (params.jsonUrl) {
        try {
          const res = await fetch(params.jsonUrl);
          if (res.ok) {
            const json = await res.json();
            await store.loadJSON(json);
          }
        } catch (err) {
          console.error('[ydesign-studio] failed to load jsonUrl', err);
        }
      }

      if (!cancelled) {
        store.ensurePagesInitialized();
        store.editor?.historyHandler.init();
        setReady(true);
        if (window.parent !== window) {
          window.parent.postMessage({ type: 'studioReady' }, '*');
        }
      }
    };

    const timer = window.setInterval(() => {
      if (store.editor) {
        window.clearInterval(timer);
        void boot();
      }
    }, 50);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [store, params.width, params.height, params.jsonUrl]);

  const onPublish = async () => {
    setPublishing(true);
    try {
      await bridge.publish();
    } finally {
      setPublishing(false);
    }
  };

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
      <header
        style={{
          height: 52,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--popover)',
        }}
      >
        <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--foreground)' }}>Ydesign Studio</div>
        <Button type="button" disabled={!ready || publishing} onClick={onPublish}>
          {publishing ? '导出中…' : params.publishLabel}
        </Button>
      </header>

      <div style={{ flex: 1, minHeight: 0 }}>
        <DesignEditorContainer className="design-app-container">
          {!hideSidePanel && (
            <SidePanelWrap>
              <SidePanel
                store={store}
                defaultSection={params.defaultSection || 'templates'}
                sections={sections ?? DEFAULT_SECTIONS}
              />
            </SidePanelWrap>
          )}
          <WorkspaceWrap>
            <Toolbar store={store} />
            <Workspace store={store} />
            <ZoomButtons store={store} />
            <RulerButton store={store} />
            <Pages store={store} />
          </WorkspaceWrap>
        </DesignEditorContainer>
      </div>
    </div>
  );
}

export default observer(App);
