import type { StoreType } from '@ydesign/react-editor/model/store';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Button } from '@ydesign/react-editor/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@ydesign/react-editor/components/ui/popover';
import { Separator } from '@ydesign/react-editor/components/ui/separator';
import { cn } from '../lib/utils';
import { observer } from 'mobx-react-lite';
import { translate } from '@ydesign/react-editor/utils/l10n';

type DownloadPageSelectorProps = {
  store: StoreType;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
};

function t(key: string, vars?: Record<string, string | number>) {
  let text = translate(key);
  if (vars) {
    Object.entries(vars).forEach(([name, value]) => {
      text = text.replace(`{${name}}`, String(value));
    });
  }
  return text;
}

function PageCheckRow({
  checked,
  onCheckedChange,
  children,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted/60"
      onClick={() => onCheckedChange(!checked)}
    >
      <span
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded border',
          checked ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background',
        )}
      >
        {checked ? <Check className="size-3" /> : null}
      </span>
      <span className="min-w-0 flex-1">{children}</span>
    </button>
  );
}

export const DownloadPageSelector = observer(({ store, selectedIds, onChange }: DownloadPageSelectorProps) => {
  const [open, setOpen] = useState(false);
  const pages = store.pages;
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const hasSelection = selectedIds.length > 0;

  const activeIndex = pages.findIndex(page => page.id === store.activePageId);
  const activePageNumber = activeIndex >= 0 ? activeIndex + 1 : 1;

  const summary = useMemo(() => {
    if (selectedIds.length === 0) {
      return translate('toolbar.selectPages');
    }
    if (selectedIds.length === pages.length) {
      return t('toolbar.allPages', { from: 1, to: pages.length });
    }
    if (selectedIds.length === 1 && selectedIds[0] === store.activePageId) {
      return t('toolbar.currentPage', { page: activePageNumber });
    }
    return t('toolbar.selectedPagesCount', { count: selectedIds.length });
  }, [activePageNumber, pages.length, selectedIds, store.activePageId]);

  const setChecked = (id: string, checked: boolean) => {
    const next = new Set(selectedIds);
    if (checked) {
      next.add(id);
    } else {
      next.delete(id);
    }
    onChange(Array.from(next));
  };

  const setAll = (checked: boolean) => {
    onChange(checked ? pages.map(page => page.id) : []);
  };

  if (pages.length <= 1) return null;

  return (
    <div className="mb-4">
      <div className="mb-2 text-muted-foreground">{translate('toolbar.selectPages')}</div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          className={cn(
            'flex h-9 w-full items-center justify-between rounded-md border bg-background px-3 text-sm shadow-xs',
            hasSelection ? 'border-input' : 'border-destructive',
          )}
        >
          <span className={cn('truncate', !hasSelection && 'text-muted-foreground')}>{summary}</span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[var(--anchor-width)] p-2">
          <div className="space-y-1">
            <PageCheckRow
              checked={selectedIds.length === pages.length}
              onCheckedChange={checked => setAll(checked)}
            >
              {t('toolbar.allPages', { from: 1, to: pages.length })}
            </PageCheckRow>
            <PageCheckRow
              checked={selectedIds.length === 1 && selectedIds[0] === store.activePageId}
              onCheckedChange={checked => {
                if (checked && store.activePageId) {
                  onChange([store.activePageId]);
                  return;
                }
                onChange(selectedIds.filter(id => id !== store.activePageId));
              }}
            >
              {t('toolbar.currentPage', { page: activePageNumber })}
            </PageCheckRow>
          </div>

          <Separator className="my-2" />

          <PageCheckRow checked={selectedIds.length === pages.length} onCheckedChange={checked => setAll(checked)}>
            {translate('toolbar.selectAllPages')}
          </PageCheckRow>

          <div className="mt-1 max-h-52 space-y-1 overflow-y-auto">
            {pages.map((page, index) => (
              <PageCheckRow
                key={page.id}
                checked={selectedSet.has(page.id)}
                onCheckedChange={checked => setChecked(page.id, checked)}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {page.thumbnail ? (
                    <img
                      src={page.thumbnail}
                      alt=""
                      className="size-10 shrink-0 rounded border border-border object-contain bg-muted/30"
                    />
                  ) : (
                    <span className="size-10 shrink-0 rounded border border-dashed border-border bg-muted/20" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate">{t('toolbar.pageNumber', { page: index + 1 })}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {page.width} × {page.height} px
                    </span>
                  </span>
                </span>
              </PageCheckRow>
            ))}
          </div>

          <Button className="mt-2 w-full" size="sm" onClick={() => setOpen(false)}>
            {translate('toolbar.selectPagesDone')}
          </Button>
        </PopoverContent>
      </Popover>
      {!hasSelection ? (
        <div className="mt-2 rounded-md bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-destructive">
          {translate('toolbar.selectPagesRequired')}
        </div>
      ) : null}
    </div>
  );
});

export function useDownloadPageSelection(store: StoreType) {
  const pageIdsKey = store.pages.map(page => page.id).join('|');
  const prevPageIdsKeyRef = useRef('');
  const [selectedPageIds, setSelectedPageIds] = useState<string[]>(() => store.pages.map(page => page.id));

  const syncSelectionWithPages = useCallback(
    (options?: { selectAll?: boolean }) => {
      const allIds = store.pages.map(page => page.id);
      if (options?.selectAll) {
        setSelectedPageIds(allIds);
        return;
      }
      setSelectedPageIds(prev => {
        const kept = prev.filter(id => allIds.includes(id));
        return kept.length > 0 ? kept : allIds;
      });
    },
    [store.pages],
  );

  useEffect(() => {
    const allIds = store.pages.map(page => page.id);
    if (allIds.length === 0) {
      setSelectedPageIds([]);
      prevPageIdsKeyRef.current = '';
      return;
    }

    setSelectedPageIds(prev => {
      const kept = prev.filter(id => allIds.includes(id));
      const prevKey = prevPageIdsKeyRef.current;
      prevPageIdsKeyRef.current = pageIdsKey;

      if (!prevKey) {
        return allIds;
      }

      if (prevKey !== pageIdsKey) {
        const prevAllIds = prevKey.split('|').filter(Boolean);
        const hadAllSelected = prevAllIds.length > 0 && kept.length === prevAllIds.length;
        return hadAllSelected ? allIds : kept;
      }

      return prev;
    });
  }, [pageIdsKey, store.pages]);

  return { selectedPageIds, setSelectedPageIds, syncSelectionWithPages };
}
