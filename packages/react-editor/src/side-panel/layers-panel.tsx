import { observer } from 'mobx-react-lite';
import { ReactSortable } from 'react-sortablejs';
import { useState } from 'react';
import { findIndex } from 'es-toolkit/compat';
import { Button, Card, Input } from '@ydesign/ui-react';
import { GripVertical, Eye, EyeClosed, LockKeyholeOpen, LockKeyhole, Trash } from 'lucide-react';

import { StoreType } from '../model/store';
import { removeTags } from '@/utils/text';
import { translate } from '@/utils/l10n';

const SortItem = observer(({ element, store }: { element: any; store: StoreType }) => {
  const [edit, setEdit] = useState(false);
  const selectIndex = findIndex(store.selectedElements, item => item?.id === element?.id) >= 0;
  const name = edit ? element.name || '' : element.name || removeTags(element.text) || `#${element.id || '空'}`;
  return (
    <Card
      className={selectIndex ? 'selected' : ''}
      style={{
        marginBottom: 6,
        backgroundColor: selectIndex ? 'rgba(22, 119, 255, 0.3)' : '',
      }}
      styles={{
        body: {
          padding: '8px 5px',
        },
      }}
      onMouseDown={e => {
        const a = e.ctrlKey || e.metaKey || e.shiftKey ? [...store.selectedElements] : [];
        if (findIndex(a, o => o.id === element.id) < 0) {
          a.push(element);
          store.selectElements(a.map(item => item.id!));

          // 启动渲染器去选择元素
          // store.selectElementsHandler(a);
          // @ts-ignore
          store.editor?.objectsHandler.selectElements(a);
        }
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ lineHeight: '30px', display: 'flex' }}>
          <div className="drag-handle" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'move', height: 30 }}>
            <GripVertical size={16} />
          </div>
          <div style={{ padding: '0 7px', opacity: 0.5, width: 65 }}>{element.type}</div>
          <div style={{ maxWidth: 138 }}>
            <Input
              style={{ minWidth: 130 }}
              placeholder={translate('sidePanel.namePlaceholder')}
              value={name}
              onFocus={() => {
                setEdit(true);
              }}
              onBlur={() => {
                setEdit(false);
              }}
              onChange={e => {
                // 这里没有办法，如果截流的话，会导致输入框的值不更新
                store.editor?.objectsHandler.update(
                  {
                    name: e.target.value,
                  },
                  element.id,
                  true
                );
                // store._triggerUpdate();
              }}
            />
          </div>
        </div>
        <div>
          <Button
            variant="ghost"
            tone="neutral"
            iconOnly
            style={{ padding: '0 7px' }}
            onClick={() => {
              store.editor?.objectsHandler.update(
                {
                  visible: !element.visible,
                },
                element.id,
                true
              );
              // store._triggerUpdate();
            }}
          >
            {element.visible ? <Eye size={16} /> : <EyeClosed size={16} />}
          </Button>
          <Button
            variant="ghost"
            tone="neutral"
            iconOnly
            style={{ padding: '0 7px' }}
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
            tone="neutral"
            iconOnly
            style={{ padding: '0 7px' }}
            onClick={() => {
              store.editor?.objectsHandler.remove(element.id);
            }}
          >
            <Trash size={16} />
          </Button>
        </div>
      </div>
    </Card>
  );
});

export const LayersPanel = observer(({ store }: { store: StoreType }) => {
  const objects = store.objects;
  const children = objects
    .map(item => ({
      id: item.id,
      name: item.name,
      type: item.type,
      visible: item.visible,
      lockMovementX: item.lockMovementX,
    }))
    .filter(item => item.id !== 'workarea');
  children.reverse();

  return (
    <div style={{ height: '100%', overflow: 'auto' }}>
      <div style={{ height: 40, paddingTop: 5 }}>{translate('sidePanel.layersTip')}</div>
      <div>{children.length === 0 ? <div>{translate('sidePanel.noLayers')}</div> : null}</div>
      <ReactSortable
        list={children}
        direction="horizontal"
        setList={newState => {
          newState.forEach((item, index) => {
            const i = newState.length - index;
            const j = findIndex(store.objects, ele => ele.id === item.id);
            if (j !== i) {
              store.editor?.layerHandler.updateLayerOrderByTargetIndex(i, true, item);
              // 这里不能删除，主要是右侧的图层顺序组件需要它的状态
              store._triggerUpdate();
              // 这里会有个问题，从上往下排序的时候会执行多次
              store.editor?.historyHandler.saveDebounced('update');
            }
          });
        }}
      >
        {children.map(item => (
          <SortItem key={item.id} element={item} store={store} />
        ))}
      </ReactSortable>
    </div>
  );
});
