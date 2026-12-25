import { importDocument, type DesignElement, type DesignPage, type FontResource } from '@ydesign/core';
import type { StoreType } from '../model/store';
import { v4 as uuid } from 'uuid';

import { useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { Search } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { ImagesGrid } from './images-grid';
import { translate } from '@/utils/l10n';
import { useActivePage } from '../hooks';

/**
 * 模板面板产品语义（参考实现，业务方可整段替换）：
 *
 * - 模板卡 =「这一页」，不是「整份工程」
 * - 替换当前页 / 末尾加一页：取模板文档首页，通过单次事务替换当前页或追加新页（均可撤销）
 * - 整体替换工程：保留远端原文档结构，走 store.loadJSON(v2)
 */
const templates = [] as TemplateCard[];

function TemplateOption({
  title,
  description,
  badge,
  selected = false,
  disabled,
  onSelect,
}: {
  title: string;
  description: string;
  badge?: string;
  selected?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'flex w-full gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors',
        'disabled:pointer-events-none disabled:opacity-50',
        selected ? 'border-primary bg-primary/5 ring-1 ring-primary/25' : 'border-border bg-card hover:bg-muted/50'
      )}
    >
      <span
        className={cn(
          'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border-2',
          selected ? 'border-primary' : 'border-muted-foreground/40'
        )}
        aria-hidden="true"
      >
        {selected ? <span className="size-2 rounded-full bg-primary" /> : null}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-2">
          <span className="text-sm font-medium">{title}</span>
          {badge ? <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">{badge}</span> : null}
        </span>
        <span className="text-xs leading-relaxed text-muted-foreground">{description}</span>
      </span>
    </button>
  );
}

export interface TemplateCard {
  id: string;
  title?: string;
  thumbnailUrl: string;
  contentUrl?: string;
  document?: unknown;
}

type TemplateApplyMode = 'replace-page' | 'append' | 'replace';

function cloneElementWithNewIds(element: DesignElement): DesignElement {
  const id = uuid();
  return element.type === 'group' ? { ...element, id, children: element.children.map(cloneElementWithNewIds) } : { ...element, id };
}

function mergeFonts(existing: readonly FontResource[], incoming: readonly FontResource[]): FontResource[] {
  if (incoming.length === 0) return [...existing];
  const existingSet = new Set(existing.map(font => font.fontFamily));
  const extra = incoming.filter(font => font.fontFamily && !existingSet.has(font.fontFamily));
  return extra.length === 0 ? [...existing] : [...existing, ...extra];
}

function applyTemplateDocument(store: StoreType, activePage: DesignPage, raw: unknown, mode: TemplateApplyMode) {
  if (mode === 'replace') {
    store.loadJSON(raw);
    return;
  }

  const { document: parsed } = importDocument(raw);
  const templatePage = parsed.pages[0];
  if (!templatePage) {
    throw new Error('Template document has no pages');
  }

  const nextChildren = templatePage.children.map(cloneElementWithNewIds);
  const existingFonts = store.editor.getState().document.fonts;
  const mergedFonts = mergeFonts(existingFonts, parsed.fonts);

  if (mode === 'append') {
    const newPageId = uuid();
    store.editor.transaction(tx => {
      if (mergedFonts.length !== existingFonts.length) tx.setFonts(mergedFonts);
      tx.addPage({
        ...templatePage,
        id: newPageId,
        children: nextChildren,
      });
    });
    store.editor.commands.setActivePage(newPageId);
    return;
  }

  // replace-page: 替换当前页的尺寸、背景与全部元素，单次事务可撤销
  store.editor.transaction(tx => {
    if (mergedFonts.length !== existingFonts.length) tx.setFonts(mergedFonts);
    tx.updatePage(activePage.id, {
      width: templatePage.width,
      height: templatePage.height,
      background: templatePage.background,
      ...(templatePage.name ? { name: templatePage.name } : {}),
    });
    for (const el of activePage.children) {
      tx.removeElement(el.id, activePage.id);
    }
    for (const el of nextChildren) {
      tx.addElement(el, activePage.id);
    }
  });
  store.editor.commands.select([]);
}

export const TemplatesPanel = observer(({ store, items = templates }: { store: StoreType; items?: readonly TemplateCard[] }) => {
  const activePage = useActivePage(store);
  const [query, setQuery] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateCard | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedMode, setSelectedMode] = useState<TemplateApplyMode>('replace-page');
  const [isApplying, setIsApplying] = useState(false);

  const closeDialog = () => {
    if (isApplying) return;
    setDialogOpen(false);
    setSelectedTemplate(null);
    setSelectedMode('replace-page');
  };

  const openDialog = (template: TemplateCard) => {
    setSelectedTemplate(template);
    setSelectedMode('replace-page');
    setDialogOpen(true);
  };

  const applyTemplate = async (mode: TemplateApplyMode) => {
    if (!selectedTemplate || isApplying) return;

    setIsApplying(true);
    try {
      let content = selectedTemplate.document;
      if (content === undefined) {
        if (!selectedTemplate.contentUrl) throw new Error('Template has no content');
        const response = await fetch(selectedTemplate.contentUrl);
        if (!response.ok) {
          throw new Error(`Failed to load template: ${response.status}`);
        }
        content = await response.json();
      }
      applyTemplateDocument(store, activePage, content, mode);
      closeDialog();
    } catch (error) {
      console.error('Failed to apply template', error);
      toast.error('模板加载失败，请确认模板为 v2 格式');
    } finally {
      setIsApplying(false);
    }
  };

  const search = query.trim().toLowerCase();
  const filtered = search ? items.filter(item => (item.title ?? '').toLowerCase().includes(search)) : [...items];

  return (
    <>
      <div className="flex h-full flex-col">
        <div className="relative mx-1 mb-2.5">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            className="pl-8"
            value={query}
            onChange={e => setQuery(e.currentTarget.value)}
            placeholder={translate('sidePanel.searchPlaceholder')}
            aria-label={translate('sidePanel.searchPlaceholder')}
          />
        </div>
        <ImagesGrid<TemplateCard>
          shadowEnabled={false}
          images={filtered}
          getPreview={item => item.thumbnailUrl}
          isLoading={false}
          error={false}
          onSelect={template => {
            openDialog(template);
          }}
        />
      </div>
      <Dialog open={dialogOpen} onOpenChange={open => (!isApplying ? (open ? setDialogOpen(true) : closeDialog()) : undefined)}>
        <DialogContent className="sm:max-w-md" showCloseButton={!isApplying}>
          <DialogHeader>
            <DialogTitle>使用模板</DialogTitle>
            <DialogDescription>
              {selectedTemplate?.title
                ? `「${selectedTemplate.title}」默认按单页模板使用；前两项不会带入模板内其他页。`
                : '默认按单页模板使用；前两项不会带入模板内其他页。'}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2" role="radiogroup" aria-label="模板使用方式">
            <TemplateOption
              badge="推荐"
              title="替换当前页"
              description="只改当前活动页，可撤销。"
              selected={selectedMode === 'replace-page'}
              disabled={isApplying}
              onSelect={() => setSelectedMode('replace-page')}
            />
            <TemplateOption
              title="在末尾添加此模板页"
              description="保留现有页面，末尾加一页，可撤销。"
              selected={selectedMode === 'append'}
              disabled={isApplying}
              onSelect={() => setSelectedMode('append')}
            />
            <Separator className="my-1" />
            <TemplateOption
              title="整体替换整个工程"
              description="整包覆盖全部页面，并清空所有撤销 / 重做历史（不可恢复）。"
              selected={selectedMode === 'replace'}
              disabled={isApplying}
              onSelect={() => setSelectedMode('replace')}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={isApplying} onClick={closeDialog}>
              取消
            </Button>
            <Button
              variant={selectedMode === 'replace' ? 'destructive' : 'default'}
              disabled={isApplying}
              onClick={() => applyTemplate(selectedMode)}
            >
              确定
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
});
