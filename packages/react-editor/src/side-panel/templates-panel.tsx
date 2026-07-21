import type { ITemplate } from '@ydesign/core';
import type { StoreType } from '../model/store';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Search } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { ImagesGrid } from './images-grid';
import { translate } from '@/utils/l10n';
import { parseDocumentInput, singleTemplateFromParsedInput } from '@ydesign/editor-store/store';

interface TemplateItem {
  thumb: string;
  content?: any;
}

// mock data
const templates = [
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

export const TemplatesPanel = observer(({ store }: { store: StoreType }) => {
  const [selectedTemplate, setSelectedTemplate] = useState<any | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  const closeDialog = () => {
    if (isApplying) return;
    setDialogOpen(false);
    setSelectedTemplate(null);
  };

  const openDialog = (template: any) => {
    setSelectedTemplate(template);
    setDialogOpen(true);
  };

  const pickSingleTemplate = (content: Record<string, unknown>): Record<string, unknown> | ITemplate => {
    const parsed = parseDocumentInput(content);
    if (!parsed) {
      return content;
    }
    return singleTemplateFromParsedInput(parsed) ?? content;
  };

  const applyTemplate = async (mode: 'replace-page' | 'append' | 'replace') => {
    if (!selectedTemplate?.contentUrl || isApplying) return;

    setIsApplying(true);
    try {
      const response = await fetch(selectedTemplate.contentUrl);
      if (!response.ok) {
        throw new Error(`Failed to load template: ${response.status}`);
      }

      const content = await response.json();
      if (mode === 'append') {
        await store.importPage(pickSingleTemplate(content));
      } else if (mode === 'replace-page') {
        await store.replacePage(pickSingleTemplate(content));
      } else {
        await store.loadJSON(content, { mode });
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
      <Dialog open={dialogOpen} onOpenChange={open => (!isApplying ? setDialogOpen(open) : undefined)}>
        <DialogContent showCloseButton={!isApplying}>
          <DialogHeader>
            <DialogTitle>使用模板</DialogTitle>
            <DialogDescription>
              {selectedTemplate?.title
                ? `「${selectedTemplate.title}」将按单页模板插入，不会带入模板内的其他页。`
                : '将按单页模板插入，不会带入模板内的其他页。'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Button disabled={isApplying} onClick={() => applyTemplate('replace-page')}>
              替换当前页（推荐）
            </Button>
            <Button variant="outline" disabled={isApplying} onClick={() => applyTemplate('append')}>
              在末尾添加此模板页
            </Button>
            <Button variant="destructive" disabled={isApplying} onClick={() => applyTemplate('replace')}>
              整体替换整个工程
            </Button>
            <p className="text-xs text-muted-foreground">
              替换或添加模板后，当前页无法通过撤销恢复为替换前的内容。
            </p>
          </div>
          <DialogFooter>
            <Button variant="ghost" disabled={isApplying} onClick={closeDialog}>
              取消
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
});
