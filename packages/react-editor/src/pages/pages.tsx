import { useEffect, useRef, useState } from 'react';
import { observer } from 'mobx-react-lite';
import styled from 'styled-components';
import { Plus, Ellipsis } from 'lucide-react';
import { Button, Dropdown, Tooltip, type DropdownMenuItem } from '@ydesign/ui-react';
import { mobileStyle } from '@/utils/screen';
import { translate } from '@/utils/l10n';
import type { StoreType } from '../model/store';

const PAGE_HEIGHT = 60;
const THUMB_DEBOUNCE_MS = 300;
/** 与 ZoomButtons / RulerButton 一致 */
const FLOAT_BOTTOM = 20;

/**
 * 与 Polotno PagesTimeline / ZoomButtons 同款：
 * height:0 + position:relative 壳插在 flex 流里（画布底 / 条顶之间），
 * 内部 absolute 的 bottom 相对这个壳，因此天然和 Zoom 水平对齐。
 */
const ToggleWrap = styled.div`
  position: relative;
  height: 0;
  pointer-events: none;
  ${mobileStyle('display: none;')}
`;

const ToggleInner = styled.div`
  position: absolute;
  bottom: ${FLOAT_BOTTOM}px;
  left: 35px;
  z-index: 12;
  pointer-events: auto;
  overflow: hidden;
  border-radius: 5px;
  box-shadow: 0 0 4px rgba(0, 0, 0, 0.12);
  background: var(--ydl-color-bg-elevated);
`;

const Panel = styled.div`
  position: relative;
  z-index: 5;
  flex-shrink: 0;
  padding: 5px 0;
  background: var(--ydl-color-bg-elevated);
  border-top: 1px solid var(--ydl-color-border);
  ${mobileStyle('display: none;')}
`;

const Scroll = styled.div`
  display: flex;
  align-items: center;
  overflow-x: auto;
  padding: 0 24px;
  width: 100%;
`;

const SceneList = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  height: ${PAGE_HEIGHT}px;
`;

const PageCard = styled.div<{ $width: number }>`
  position: relative;
  display: flex;
  flex-shrink: 0;
  width: ${props => props.$width}px;
  height: ${PAGE_HEIGHT}px;
  margin-right: 10px;
  border-radius: 15px;

  &:hover .yd-page-menu {
    opacity: 1;
    pointer-events: auto;
  }
`;

const PageThumb = styled.div`
  width: 100%;
  height: 100%;
  border-radius: 15px;
  background-color: #fff;
  background-repeat: no-repeat;
  background-position: center;
  background-size: cover;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--ydl-color-text-tertiary);
  font-size: 12px;
`;

const PageBorder = styled.div<{ $active?: boolean }>`
  position: absolute;
  inset: 0;
  border-radius: 15px;
  border: 2px solid ${props => (props.$active ? 'color-mix(in srgb, var(--ydl-color-primary) 90%, transparent)' : 'lightgrey')};
  z-index: 1;
  pointer-events: none;
`;

const PageMenu = styled.div`
  position: absolute;
  z-index: 20;
  top: 5px;
  right: 5px;
  opacity: 0;
  pointer-events: none;
`;

const AddSlot = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${PAGE_HEIGHT}px;
  height: ${PAGE_HEIGHT}px;
  flex-shrink: 0;
`;

function pagePreviewWidth(width: number, height: number) {
  if (!height) return PAGE_HEIGHT;
  return Math.max(40, (PAGE_HEIGHT / height) * width);
}

const SceneItem = observer(({ store, pageId }: { store: StoreType; pageId: string }) => {
  const page = store.pages.find(item => item.id === pageId);
  if (!page) return null;

  const active = page.id === store.activePageId;
  const width = pagePreviewWidth(page.width || store.width, page.height || store.height);
  const canDelete = store.pages.length > 1;

  const menuItems: DropdownMenuItem[] = [
    {
      key: 'duplicate',
      label: translate('workspace.duplicatePage'),
      onClick: () => {
        void store.clonePage(page.id);
      },
    },
    {
      key: 'add',
      label: translate('workspace.addPage'),
      onClick: () => {
        void store.addPage();
      },
    },
  ];

  if (canDelete) {
    menuItems.push({
      key: 'remove',
      label: translate('workspace.removePage'),
      onClick: () => {
        void store.deletePage(page.id);
      },
    });
  }

  return (
    <PageCard $width={width} className={active ? 'yd-page-selected' : undefined}>
      <PageThumb
        style={page.thumbnail ? { backgroundImage: `url("${page.thumbnail}")` } : undefined}
        onClick={() => {
          if (!active) {
            void store.setActivePage(page.id);
          }
        }}
        title={page.name}
      >
        {!page.thumbnail ? page.name : null}
      </PageThumb>
      <PageBorder $active={active} />
      {active && (
        <PageMenu className="yd-page-menu" onClick={e => e.stopPropagation()}>
          <Dropdown placement="top-end" menu={{ items: menuItems }}>
            <span style={{ display: 'inline-flex' }}>
              <Button variant="solid" tone="neutral" iconOnly size="sm" style={{ minHeight: 20, borderRadius: 10, padding: '0 6px' }}>
                <Ellipsis size={14} />
              </Button>
            </span>
          </Dropdown>
        </PageMenu>
      )}
    </PageCard>
  );
});

export type PagesProps = {
  store: StoreType;
  /** 默认是否展开多页条 */
  defaultOpened?: boolean;
};

/**
 * 多页条（用法对齐 Polotno `<PagesTimeline store={store} />`）：
 *
 * ```tsx
 * <WorkspaceWrap>
 *   <Toolbar store={store} />
 *   <Workspace store={store} />
 *   <ZoomButtons store={store} />
 *   <Pages store={store} />
 * </WorkspaceWrap>
 * ```
 */
export const Pages = observer(({ store, defaultOpened = true }: PagesProps) => {
  const [opened, setOpened] = useState(defaultOpened);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleThumbnailRefresh = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      void store.refreshPageThumbnail();
    }, THUMB_DEBOUNCE_MS);
  };

  useEffect(() => {
    if (!store.editor) return;
    store.ensurePagesInitialized();
    void store.refreshPageThumbnail();
  }, [store, store.editor]);

  useEffect(() => {
    const editor = store.editor;
    if (!editor) return;

    const canvas = editor.customCanvas.canvas;
    const onCanvasChange = () => scheduleThumbnailRefresh();

    canvas.on('object:modified', onCanvasChange);
    canvas.on('object:added', onCanvasChange);
    canvas.on('object:removed', onCanvasChange);

    const onEditorChange = () => scheduleThumbnailRefresh();
    editor.on('object:modified', onEditorChange);
    editor.on('history:changed', onEditorChange);
    editor.on('scene:changed', onEditorChange);
    editor.on('workarea:changed', onEditorChange);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      canvas.off('object:modified', onCanvasChange);
      canvas.off('object:added', onCanvasChange);
      canvas.off('object:removed', onCanvasChange);
      editor.off('object:modified', onEditorChange);
      editor.off('history:changed', onEditorChange);
      editor.off('scene:changed', onEditorChange);
      editor.off('workarea:changed', onEditorChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, store.editor]);

  useEffect(() => {
    if (!store.editor || !store.activePageId) return;
    scheduleThumbnailRefresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.backgroundColor]);

  if (!store.editor) {
    return null;
  }

  const pages = store.pages;

  return (
    <>
      {/* height:0 壳：插在 flex 流的画布底边，与 ZoomButtons 同一参照 */}
      <ToggleWrap>
        <ToggleInner>
          <Button variant="ghost" tone="neutral" size="sm" style={{ height: 35, padding: '0 10px' }} onClick={() => setOpened(v => !v)}>
            {translate('workspace.pages') || 'Pages'}
          </Button>
        </ToggleInner>
      </ToggleWrap>

      {opened && (
        <Panel>
          <Scroll>
            <SceneList>
              {pages.length === 0 ? (
                <span style={{ fontSize: 12, color: 'var(--ydl-color-text-tertiary)', alignSelf: 'center' }}>{translate('workspace.noPages')}</span>
              ) : (
                pages.map(page => <SceneItem key={page.id} store={store} pageId={page.id} />)
              )}
              <AddSlot>
                <Tooltip title={translate('workspace.addPage')} placement="top">
                  <Button
                    variant="ghost"
                    tone="neutral"
                    iconOnly
                    style={{ width: PAGE_HEIGHT, height: PAGE_HEIGHT, border: '1px dashed var(--ydl-color-border)', borderRadius: 15 }}
                    onClick={() => {
                      void store.addPage();
                    }}
                  >
                    <Plus size={18} />
                  </Button>
                </Tooltip>
              </AddSlot>
            </SceneList>
          </Scroll>
        </Panel>
      )}
    </>
  );
});

export default Pages;
