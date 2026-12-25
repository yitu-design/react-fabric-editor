import type { DesignElement } from '@ydesign/core';
import { observer } from 'mobx-react-lite';
import { ReactSortable } from 'react-sortablejs';
import { memo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Item, ItemActions, ItemContent, ItemMedia } from '@/components/ui/item';
import { GripVertical, Eye, EyeClosed, LockKeyholeOpen, LockKeyhole, Trash } from 'lucide-react';

import type { StoreType } from '../model/store';
import { cn } from '@/lib/utils';
import { removeTags } from '@/utils/text';
import { translate } from '@/utils/l10n';
import { useLayers, useSelection } from '../hooks';

// 未修改的元素引用不变，改一个图层不会重渲染其他行
const SortItem = memo(function SortItem({
  element,
  store,
  activeIds,
  select,
}: {
  element: DesignElement;
  store: StoreType;
  activeIds: readonly string[];
  select: (ids: string[]) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const selected = activeIds.includes(element.id);
  const name = element.name || (element.type === 'text' && removeTags(element.text)) || `#${element.id}`;
  const { commands } = store.editor;
  return (
    <Item
      size="xs"
      variant="outline"
      className={cn('flex-nowrap gap-1 px-1.5 py-1', selected && 'border-primary bg-primary/10')}
      onMouseDown={e => {
        const multi = e.ctrlKey || e.metaKey || e.shiftKey;
        select(multi ? (selected ? activeIds.filter(id => id !== element.id) : [...activeIds, element.id]) : [element.id]);
      }}
    >
      <ItemMedia className="drag-handle h-7 cursor-move text-muted-foreground" variant="icon">
        <GripVertical size={16} />
      </ItemMedia>
      <ItemContent className="min-w-0 flex-row items-center gap-1">
        <span className="w-14 shrink-0 truncate px-1 text-xs text-muted-foreground">{element.type}</span>
        <Input
          className="h-7 min-w-0 flex-1 px-2"
          placeholder={translate('sidePanel.namePlaceholder')}
          value={draft ?? name}
          onFocus={() => setDraft(element.name ?? '')}
          onBlur={() => {
            if (draft !== null && draft !== (element.name ?? '')) commands.updateElement(element.id, { name: draft });
            setDraft(null);
          }}
          onChange={e => setDraft(e.currentTarget.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur();
          }}
        />
      </ItemContent>
      <ItemActions className="gap-0" onMouseDown={e => e.stopPropagation()}>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={element.visible ? '隐藏图层' : '显示图层'}
          onClick={() => commands.updateElement(element.id, { visible: !element.visible })}
        >
          {element.visible ? <Eye size={16} /> : <EyeClosed size={16} />}
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={element.locked ? '解锁图层' : '锁定图层'}
          onClick={() => commands.updateElement(element.id, { locked: !element.locked })}
        >
          {element.locked ? <LockKeyhole size={16} /> : <LockKeyholeOpen size={16} />}
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          className="hover:text-destructive"
          aria-label="删除图层"
          disabled={element.locked}
          onClick={() => commands.removeElement(element.id)}
        >
          <Trash size={16} />
        </Button>
      </ItemActions>
    </Item>
  );
});

export const LayersPanel = observer(({ store }: { store: StoreType }) => {
  const children = [...useLayers(store)].reverse();
  const { selectionIds, select } = useSelection(store);

  return (
    <div className="h-full overflow-auto">
      <div className="h-10 pt-1.5 text-sm text-muted-foreground">{translate('sidePanel.layersTip')}</div>
      {children.length === 0 && <div className="py-8 text-center text-sm text-muted-foreground">{translate('sidePanel.noLayers')}</div>}
      <ReactSortable
        className="flex flex-col gap-1.5"
        list={children.map(({ id }) => ({ id }))}
        direction="vertical"
        handle=".drag-handle"
        // Sortable 会改写 list 中的拖动态；顺序只在拖拽完成时提交一次。
        setList={() => {}}
        onEnd={({ oldIndex, newIndex }) => {
          if (oldIndex == null || newIndex == null || oldIndex === newIndex) return;
          const item = children[oldIndex];
          if (item && !item.locked) store.editor.commands.reorderElement(item.id, children.length - 1 - newIndex);
        }}
      >
        {children.map(item => (
          <SortItem key={item.id} element={item} store={store} activeIds={selectionIds} select={select} />
        ))}
      </ReactSortable>
    </div>
  );
});
