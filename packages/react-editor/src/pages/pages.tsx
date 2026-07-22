import { useEffect, useRef, useState } from 'react';
import { observer } from 'mobx-react-lite';
import styled from 'styled-components';
import { Plus, Ellipsis } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { mobileStyle } from '@/utils/screen';
import { translate } from '@/utils/l10n';
import type { StoreType } from '../model/store';

const PAGE_HEIGHT = 60;
/** 竖图 / 方图缩略图槽最大 1:1 */
const THUMB_MAX_SQUARE = PAGE_HEIGHT;
/** 横图缩略图最大宽度（稿定式：超宽画布不撑满整条） */
const THUMB_MAX_WIDTH = 120;
const THUMB_MIN_WIDTH = 40;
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
`;

const Panel = styled.div`
  position: relative;
  z-index: 5;
  flex-shrink: 0;
  padding: 5px 0;
  background: var(--background);
  border-top: 1px solid var(--border);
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
  background-color: var(--muted);
  background-repeat: no-repeat;
  background-position: center;
  background-size: contain;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--muted-foreground);
  font-size: 12px;
  overflow: hidden;
`;

/**
 * 多页缩略图槽尺寸（稿定式）：
 * - 竖图 / 方图：槽位不超过 1:1，图在方框内 contain
 * - 横图：按宽高比拉宽，但不超过 THUMB_MAX_WIDTH
 */
export function pagePreviewDimensions(pageWidth: number, pageHeight: number) {
  const w = pageWidth > 0 ? pageWidth : THUMB_MAX_SQUARE;
  const h = pageHeight > 0 ? pageHeight : THUMB_MAX_SQUARE;
  const aspect = w / h;

  if (aspect <= 1) {
    return { width: THUMB_MAX_SQUARE, height: PAGE_HEIGHT };
  }

  const naturalWidth = PAGE_HEIGHT * aspect;
  const width = Math.min(THUMB_MAX_WIDTH, Math.max(THUMB_MIN_WIDTH, naturalWidth));
  return { width, height: PAGE_HEIGHT };
}

const PageBorder = styled.div<{ $active?: boolean }>`
  position: absolute;
  inset: 0;
  border-radius: 15px;
  border: 2px solid ${props => (props.$active ? 'var(--primary)' : 'var(--border)')};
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

const SceneItem = observer(({ store, pageId }: { store: StoreType; pageId: string }) => {
  const page = store.pages.find(item => item.id === pageId);
  if (!page) return null;

  const active = page.id === store.activePageId;
  const { width } = pagePreviewDimensions(page.width || store.width, page.height || store.height);
  const canDelete = store.pages.length > 1;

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
          <DropdownMenu>
            <DropdownMenuTrigger
              className={buttonVariants({
                variant: 'secondary',
                size: 'icon-xs',
                className: 'rounded-full',
              })}
              aria-label="页面操作"
            >
              <Ellipsis size={14} />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="end">
              <DropdownMenuGroup>
                <DropdownMenuItem
                  onClick={() => {
                    void store.clonePage(page.id);
                  }}
                >
                  {translate('workspace.duplicatePage')}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    void store.addPage();
                  }}
                >
                  {translate('workspace.addPage')}
                </DropdownMenuItem>
                {canDelete && (
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => {
                      void store.deletePage(page.id);
                    }}
                  >
                    {translate('workspace.removePage')}
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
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
 * 多页缩略图条。
 *
 * 缩略图刷新规则（勿与 pages[].data 混淆，详见 multi-page-scenes.md §J）：
 * - 仅通过 store.refreshPageThumbnail()，且只在「canvas 正在显示 active 页」时有效
 * - 编辑态：object/history/workarea 变更 → 300ms 防抖
 * - 切页 / hydrate：不调度（store 已在 switchScene 前后负责）
 * - 不监听 scene:changed，避免 switch 后误把空白 canvas 写入离开页
 */
export const Pages = observer(({ store, defaultOpened = true }: PagesProps) => {
  const [opened, setOpened] = useState(defaultOpened);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleThumbnailRefresh = () => {
    // 切页 / 批量补图期间 canvas 与 activePageId 可能短暂不一致，禁止防抖写入
    if (store._switchingPage || store._hydratingThumbnails) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      if (store._switchingPage || store._hydratingThumbnails) return;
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
    editor.on('workarea:changed', onEditorChange);
    // 不在 scene:changed 上刷缩略图：切页由 setActivePage 负责，此处 Debounce 易在 switch 后误写离开页

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      canvas.off('object:modified', onCanvasChange);
      canvas.off('object:added', onCanvasChange);
      canvas.off('object:removed', onCanvasChange);
      editor.off('object:modified', onEditorChange);
      editor.off('history:changed', onEditorChange);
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
          <Button variant="outline" size="sm" className="h-[35px]" onClick={() => setOpened(v => !v)}>
            {translate('workspace.pages') || 'Pages'}
          </Button>
        </ToggleInner>
      </ToggleWrap>

      {opened && (
        <Panel>
          <Scroll>
            <SceneList>
              {pages.length === 0 ? (
                <span className="self-center text-xs text-muted-foreground">{translate('workspace.noPages')}</span>
              ) : (
                pages.map(page => <SceneItem key={page.id} store={store} pageId={page.id} />)
              )}
              <AddSlot style={{ border: '1px dashed var(--border)', borderRadius: 15 }}>
                <Tooltip>
                  <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-[60px]"
                      aria-label={translate('workspace.addPage')}
                      onClick={() => {
                        void store.addPage();
                      }}
                    >
                      <Plus size={18} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top">{translate('workspace.addPage')}</TooltipContent>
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
