import type { FabricObject } from '@ydesign/core/legacy';
import { observer } from 'mobx-react-lite';
import { ReactSortable } from 'react-sortablejs';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Item, ItemActions, ItemContent, ItemMedia } from '@/components/ui/item';
import { GripVertical, Eye, EyeClosed, LockKeyholeOpen, LockKeyhole, Trash } from 'lucide-react';

import type { StoreType } from '../model/store';
import { cn } from '@/lib/utils';
import { removeTags } from '@/utils/text';
import { translate } from '@/utils/l10n';
import { canvasView, useCanvasLayers, type LayerItem } from '@/canvas-view';

const SortItem = ({
  element,
  store,
  selected,
  activeIds,
}: {
  element: LayerItem;
  store: StoreType;
  selected: boolean;
  activeIds: readonly string[];
}) => {
  const [edit, setEdit] = useState(false);
  const name = edit ? element.name || '' : element.name || removeTags(element.text) || `#${element.id || '空'}`;
  return (
    <Item
      size="xs"
      variant="outline"
      className={cn('flex-nowrap gap-1 px-1.5 py-1', selected && 'border-primary bg-primary/10')}
      onMouseDown={e => {
        const ids = e.ctrlKey || e.metaKey || e.shiftKey ? [...activeIds] : [];
        if (!ids.includes(element.id)) {
          ids.push(element.id);
          store.selectElements(ids);
          store.editor?.objectsHandler.selectElements(ids.map(id => ({ id }) as FabricObject));
        }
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
          value={name}
          onFocus={() => {
            setEdit(true);
          }}
          onBlur={() => {
            setEdit(false);
          }}
          onChange={e => {
            // 改的是 Fabric 对象，改完立刻写入图层快照，输入框才能跟上
            store.editor?.objectsHandler.update(
              {
                name: e.target.value,
              },
              element.id,
              true
            );
            canvasView.refresh('layer-name');
          }}
        />
      </ItemContent>
      <ItemActions className="gap-0" onMouseDown={e => e.stopPropagation()}>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={element.visible ? '隐藏图层' : '显示图层'}
          onClick={() => {
            store.editor?.objectsHandler.update(
              {
                visible: !element.visible,
              },
              element.id,
              true
            );
            canvasView.refresh('layer-visible');
          }}
        >
          {element.visible ? <Eye size={16} /> : <EyeClosed size={16} />}
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={element.lockMovementX ? '解锁图层' : '锁定图层'}
          onClick={() => {
            if (element?.lockMovementX) {
              store.editor?.lockHandler.unlock(element.id);
            } else {
              store.editor?.lockHandler.lock(element.id);
            }
          }}
        >
          {element.lockMovementX ? <LockKeyhole size={16} /> : <LockKeyholeOpen size={16} />}
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          className="hover:text-destructive"
          aria-label="删除图层"
          onClick={() => {
            store.editor?.objectsHandler.remove(element.id);
          }}
        >
          <Trash size={16} />
        </Button>
      </ItemActions>
    </Item>
  );
};

export const LayersPanel = observer(({ store }: { store: StoreType }) => {
  const layers = useCanvasLayers();
  const children = [...layers.items].reverse();

  return (
    <div className="h-full overflow-auto">
      <div className="h-10 pt-1.5 text-sm text-muted-foreground">{translate('sidePanel.layersTip')}</div>
      {children.length === 0 && <div className="py-8 text-center text-sm text-muted-foreground">{translate('sidePanel.noLayers')}</div>}
      <ReactSortable
        className="flex flex-col gap-1.5"
        list={children}
        direction="vertical"
        setList={newState => {
          newState.forEach((item, index) => {
            const i = newState.length - index;
            const objects = store.editor?.customCanvas.canvas.getObjects() ?? [];
            const j = objects.findIndex(ele => ele.id === item.id);
            if (j !== i) {
              store.editor?.layerHandler.updateLayerOrderByTargetIndex(i, true, item);
              canvasView.refresh('layer-order');
              // 从上往下排序时，同一次 setList 里可能命中多项
              store.editor?.historyHandler.saveDebounced('update');
            }
          });
        }}
      >
        {children.map(item => (
          <SortItem key={item.id} element={item} store={store} selected={layers.activeIds.includes(item.id)} activeIds={layers.activeIds} />
        ))}
      </ReactSortable>
    </div>
  );
});
