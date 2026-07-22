import type { ITemplate } from '@ydesign/core';
import type { StoreType } from '../model/store';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { Search } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { ImagesGrid } from './images-grid';
import { translate } from '@/utils/l10n';
import { parseDocumentInput, singleTemplateFromParsedInput } from '@ydesign/editor-store/store';

interface TemplateItem {
  thumb: string;
  content?: any;
}

type TemplateApplyMode = 'replace-page' | 'append' | 'replace';

/**
 * 模板面板产品语义（参考实现，业务方可整段替换）：
 *
 * - 模板卡 =「这一页」，不是「整份工程」
 * - 替换当前页 / 末尾加一页：先抽单页，再 replacePage / importPage
 * - 整体替换工程：保留远端原文档结构，走 loadJSON(replace)
 *
 * 详见 docs/architecture/multi-page-scenes.md §4.0
 */
// mock data — 演示用；生产请接业务模板 API
const templates = [
  {
    id: '6a606b30924288b661900a18',
    title: '清明节节日实景风海报',
    categoryId: '6a461f9a029aa4bd6acb0090',
    categoryName: '推荐模板',
    categorySlug: 'recommend',
    creator: {
      displayName: null,
      avatarUrl: null,
    },
    thumbnailUrl: 'https://static.yitu-design.com/templates/20260722/6a447948657ec5c30d466e25/assets/c1bd237b-d2c7-41ab-925f-e2e6bf8fbb33.png',
    width: 1242,
    height: 2208,
    viewCount: 0,
    likeCount: 0,
    createdAt: '2026-07-22T07:03:12.373Z',
    contentUrl: 'https://static.yitu-design.com/templates/20260722/6a447948657ec5c30d466e25/json/1aea22d6-79d1-4331-8fc1-32d5d632cf68.json',
    scope: 'common',
    status: 'published',
    updatedAt: '2026-07-22T07:03:12.373Z',
    sourcePsdUrl: 'https://static.yitu-design.com/templates/20260722/6a447948657ec5c30d466e25/source/b23fc91c-ec1b-4397-acca-92c251bc27ca.psd',
  },
  {
    id: '6a47271ed9728deeac26bb10',
    title: '1',
    categoryId: '6a461f9a029aa4bd6acb0090',
    categoryName: '推荐模板',
    categorySlug: 'recommend',
    creator: {
      displayName: null,
      avatarUrl: null,
    },
    thumbnailUrl: 'https://static.yitu-design.com/templates/20260703/6a447948657ec5c30d466e25/assets/49fd6e11-afbf-4fe2-85a3-00fc747795b2.png',
    width: 1920,
    height: 1080,
    viewCount: 0,
    likeCount: 0,
    createdAt: '2026-07-03T03:06:06.171Z',
    contentUrl: 'https://static.yitu-design.com/templates/20260703/6a447948657ec5c30d466e25/json/69ae1acd-9655-407d-9cfa-eeb981656230.json',
    scope: 'common',
    status: 'published',
    updatedAt: '2026-07-03T03:06:06.171Z',
    sourcePsdUrl: 'https://static.yitu-design.com/templates/20260703/6a447948657ec5c30d466e25/source/70f54ac4-d1e5-4b0b-b9d5-0d6b70ebe0f4.psd',
  },
  {
    id: '6a44d7b19064bd05545f69e1',
    title: '3',
    categoryId: '6a461f9a029aa4bd6acb0090',
    categoryName: '推荐模板',
    categorySlug: 'recommend',
    creator: {
      displayName: null,
      avatarUrl: null,
    },
    thumbnailUrl: 'https://static.yitu-design.com/templates/20260701/6a447948657ec5c30d466e25/assets/5092ddf6-7f87-47d5-85b5-8b93e02499e9.png',
    width: 1920,
    height: 1080,
    viewCount: 0,
    likeCount: 0,
    createdAt: '2026-07-01T09:02:41.081Z',
    contentUrl: 'https://static.yitu-design.com/templates/20260701/6a447948657ec5c30d466e25/json/e4cc3cac-c5d6-4511-96f6-b1d7f58ae173.json',
    scope: 'common',
    status: 'published',
    updatedAt: '2026-07-03T03:05:18.939Z',
    sourcePsdUrl: 'https://static.yitu-design.com/templates/20260701/6a447948657ec5c30d466e25/source/e47c2769-3a9c-4ae9-aff4-a214959b8d7c.psd',
  },
  {
    id: '6a44b4c4a9a3e99c68d7ec99',
    title: '浮生如梦',
    categoryId: '6a44b2e1e326660e1e5d3bdc',
    categoryName: '海报设计',
    categorySlug: 'poster',
    creator: {
      displayName: null,
      avatarUrl: null,
    },
    thumbnailUrl: 'https://static.yitu-design.com/templates/20260707/6a44b4c4a9a3e99c68d7ec99/thumbnail.b1623dfe-0152-451c-a406-9989f81386e2.jpg',
    width: 1920,
    height: 1080,
    viewCount: 0,
    likeCount: 0,
    createdAt: '2026-07-01T06:33:40.044Z',
    contentUrl: 'https://static.yitu-design.com/templates/20260707/6a44b4c4a9a3e99c68d7ec99/content.b1623dfe-0152-451c-a406-9989f81386e2.json',
    scope: 'common',
    status: 'published',
    updatedAt: '2026-07-07T05:23:09.432Z',
    sourcePsdUrl: 'https://static.yitu-design.com/templates/20260701/6a447948657ec5c30d466e25/source/3fc4c1f7-101f-4f31-9a7a-0dfbffe402f2.psd',
  },
];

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
        selected ? 'border-primary bg-primary/5 ring-1 ring-primary/25' : 'border-border bg-card hover:bg-muted/50',
      )}
    >
      <span
        className={cn(
          'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border-2',
          selected ? 'border-primary' : 'border-muted-foreground/40',
        )}
        aria-hidden="true"
      >
        {selected ? <span className="size-2 rounded-full bg-primary" /> : null}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-2">
          <span className="text-sm font-medium">{title}</span>
          {badge ? (
            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">{badge}</span>
          ) : null}
        </span>
        <span className="text-xs leading-relaxed text-muted-foreground">{description}</span>
      </span>
    </button>
  );
}

/** 模板卡只消费「这一页」；整体替换工程才保留原文档多页结构 */
function asTemplatePage(content: Record<string, unknown>): Record<string, unknown> | ITemplate {
  const parsed = parseDocumentInput(content);
  if (!parsed) return content;
  return singleTemplateFromParsedInput(parsed) ?? content;
}

export const TemplatesPanel = observer(({ store }: { store: StoreType }) => {
  const [selectedTemplate, setSelectedTemplate] = useState<(typeof templates)[number] | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedMode, setSelectedMode] = useState<TemplateApplyMode>('replace-page');
  const [isApplying, setIsApplying] = useState(false);

  const closeDialog = () => {
    if (isApplying) return;
    setDialogOpen(false);
    setSelectedTemplate(null);
    setSelectedMode('replace-page');
  };

  const openDialog = (template: (typeof templates)[number]) => {
    setSelectedTemplate(template);
    setSelectedMode('replace-page');
    setDialogOpen(true);
  };

  const applyTemplate = async (mode: TemplateApplyMode) => {
    if (!selectedTemplate?.contentUrl || isApplying) return;

    setIsApplying(true);
    try {
      const response = await fetch(selectedTemplate.contentUrl);
      if (!response.ok) {
        throw new Error(`Failed to load template: ${response.status}`);
      }

      const content = await response.json();
      if (mode === 'append') {
        await store.importPage(asTemplatePage(content));
      } else if (mode === 'replace-page') {
        await store.replacePage(asTemplatePage(content));
      } else {
        await store.loadJSON(content, { mode: 'replace' });
      }
      closeDialog();
    } catch (error) {
      console.error('Failed to apply template', error);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <>
      <div className="flex h-full flex-col">
        <div className="relative mx-1 mb-2.5">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            className="pl-8"
            placeholder={translate('sidePanel.searchPlaceholder')}
            aria-label={translate('sidePanel.searchPlaceholder')}
          />
        </div>
        <ImagesGrid<TemplateItem>
          shadowEnabled={false}
          images={templates.map(template => ({
            thumb: template.thumbnailUrl,
            content: template,
          }))}
          getPreview={e => e?.thumb}
          isLoading={false}
          error={false}
          onSelect={template => {
            openDialog(template.content);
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
