import { useEffect, useState } from 'react';

import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import { SidePanel, DEFAULT_SECTIONS } from '@ydesign/react-editor/side-panel';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { RulerButton } from '@ydesign/react-editor/toolbar/ruler-button';
import { PagesTimeline } from '@ydesign/react-editor/pages-timeline';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { Button } from '@ydesign/react-editor/components/ui/button';

import { attachIframeBridge } from './bridge';
import type { StudioQueryParams } from './iframe-bridge';

type AppProps = {
  store: StoreType;
  params: StudioQueryParams;
};

export default function App({ store, params }: AppProps) {
  const [bridge, setBridge] = useState<ReturnType<typeof attachIframeBridge> | null>(null);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    const connection = attachIframeBridge(store, params.jsonUrl);
    let disposed = false;
    void connection.ready.then(() => {
      if (disposed) return;
      setBridge(connection);
      if (window.parent !== window) {
        window.parent.postMessage({ type: 'studioReady' }, '*');
      }
    });

    return () => {
      disposed = true;
      connection.dispose();
    };
  }, [store, params.jsonUrl]);

  const onPublish = async () => {
    if (!bridge) return;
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
        <Button type="button" disabled={!bridge || publishing} onClick={onPublish}>
          {publishing ? '导出中…' : params.publishLabel}
        </Button>
      </header>

      <div style={{ flex: 1, minHeight: 0 }}>
        <DesignEditorContainer className="design-app-container">
          {params.sections !== false && (
            <SidePanelWrap>
              <SidePanel
                store={store}
                defaultSection={params.defaultSection || 'templates'}
                sections={params.sections ?? DEFAULT_SECTIONS}
              />
            </SidePanelWrap>
          )}
          <WorkspaceWrap>
            <Toolbar store={store} />
            <Workspace store={store} />
            <ZoomButtons store={store} />
            <RulerButton store={store} />
            <PagesTimeline store={store} />
          </WorkspaceWrap>
        </DesignEditorContainer>
      </div>
    </div>
  );
}
