import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import styled from 'styled-components';
import { Plus, Ellipsis } from 'lucide-react';
import type { DesignPage } from '@ydesign/core';
import { Button, buttonVariants } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { mobileStyle } from '@/utils/screen';
import { translate } from '@/utils/l10n';
import { usePages } from '../hooks';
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

/** 以页 ID 导出，不切换活动页，也不把缩略图写回文档。 */
function useThumbnail(store: StoreType, pageId: string) {
  const [thumbnail, setThumbnail] = useState<string>();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let pending: AbortController | undefined;
    const schedule = () => {
      clearTimeout(timer);
      pending?.abort();
      timer = setTimeout(async () => {
        const page = store.pages.find(item => item.id === pageId);
        if (!page) return;
        pending = new AbortController();
        const { signal } = pending;
        try {
          const pixelRatio = Math.min(1, (2 * THUMB_MAX_WIDTH) / page.width, (2 * PAGE_HEIGHT) / page.height);
          const url = await store.toDataURL({ pageId, pixelRatio, signal });
          if (!signal.aborted) setThumbnail(url);
        } catch {
          if (!signal.aborted) setThumbnail(undefined);
        }
      }, THUMB_DEBOUNCE_MS);
    };
    schedule();
    const off = store.editor.on('document:changed', ({ changes, source }) => {
      if (source === 'load' || source === 'history' || changes.some(c => 'pageId' in c && c.pageId === pageId)) {
        schedule();
      }
    });
    return () => {
      clearTimeout(timer);
      pending?.abort();
      off();
    };
  }, [store, pageId]);
  return thumbnail;
}

const SceneItem = observer(
  ({ store, page, active, canDelete }: { store: StoreType; page: DesignPage; active: boolean; canDelete: boolean }) => {
    const thumbnail = useThumbnail(store, page.id);
    const { width } = pagePreviewDimensions(page.width, page.height);

    return (
      <PageCard $width={width} className={active ? 'yd-page-selected' : undefined}>
        <PageThumb
          as="button"
          type="button"
          aria-label={page.name || page.id}
          aria-current={active ? 'page' : undefined}
          style={thumbnail ? { backgroundImage: `url("${thumbnail}")` } : undefined}
          onClick={() => {
            if (!active) {
              store.setActivePage(page.id);
            }
          }}
          title={page.name}
        >
          {!thumbnail ? page.name : null}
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
                      store.clonePage(page.id);
                    }}
                  >
                    {translate('workspace.duplicatePage')}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      store.addPage();
                    }}
                  >
                    {translate('workspace.addPage')}
                  </DropdownMenuItem>
                  {canDelete && (
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => {
                        store.deletePage(page.id);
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
  }
);

export type PagesProps = {
  store: StoreType;
  /** 默认是否展开多页条 */
  defaultOpened?: boolean;
};

export const PagesTimeline = observer(({ store, defaultOpened = true }: PagesProps) => {
  const [opened, setOpened] = useState(defaultOpened);
  const { pages, activePageId } = usePages(store);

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
                pages.map(page => (
                  <SceneItem
                    key={page.id}
                    store={store}
                    page={page}
                    active={page.id === activePageId}
                    canDelete={pages.length > 1}
                  />
                ))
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
                        store.addPage();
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

export const Pages = PagesTimeline;
export default PagesTimeline;
