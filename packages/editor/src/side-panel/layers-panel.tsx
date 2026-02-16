import { observer } from 'mobx-react-lite';
import { ReactSortable } from 'react-sortablejs';
import { useState } from 'react';
import { findIndex } from 'es-toolkit/compat';
import { Button, Card, Input } from 'antd';
import { GripVertical, Eye, EyeClosed, LockKeyholeOpen, LockKeyhole, Trash } from 'lucide-react';
import type { Textbox } from '@ydesign/core';

import { StoreType } from '../model/store';
import { removeTags } from '@/utils/text';

const SortItem = observer(({ element, store }: { element: Textbox; store: StoreType }) => {
  const [edit, setEdit] = useState(false);
  const selectIndex = findIndex(store.selectedElements, item => item.id === element.id) >= 0;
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
    >
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ lineHeight: '30px', display: 'flex' }}>
          <div
            className="drag-handle"
            style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'move', height: 30 }}
          >
            <GripVertical size={16} />
          </div>
          <div style={{ padding: '0 7px', opacity: 0.5, width: 65 }}>{element.type}</div>
          <div style={{ maxWidth: 138 }}>
            <Input
              style={{ minWidth: 130 }}
              placeholder="Type element name..."
              value={name}
              onFocus={() => {
                setEdit(true);
              }}
              onBlur={() => {
                setEdit(false);
              }}
              onChange={e => {
                store.editor?.objectsHandler.update(
                  {
                    name: e.target.value,
                  },
                  element.id
                );
                store._triggerUpdate();
              }}
            />
          </div>
        </div>
        <div>
          <Button
            type="text"
            styles={{ root: { padding: '0 7px' } }}
            onClick={() => {
              store.editor?.objectsHandler.update(
                {
                  visible: !element.visible,
                },
                element.id
              );
              store._triggerUpdate();
            }}
          >
            {element.visible ? <Eye size={16} /> : <EyeClosed size={16} />}
          </Button>
          <Button
            type="text"
            styles={{ root: { padding: '0 7px' } }}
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
            type="text"
            styles={{ root: { padding: '0 7px' } }}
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
  const objects = store.objects.filter(item => item.id !== 'workarea');
  const children = objects.reverse();
  console.log('LayersPanel objects 更新 ---> ', children);
  return (
    <div style={{ height: '100%', overflow: 'auto' }}>
      <div style={{ height: 40, paddingTop: 5 }}>Elements on your active page:</div>
      <div>{children.length === 0 ? <div>No elements on the page...</div> : null}</div>
      <ReactSortable
        list={children}
        direction="horizontal"
        setList={newState => {
          newState.forEach((ele, index) => {
            const i = newState.length - index;
            // console.log('LayersPanel setList 更新 ---> ', store.objects.indexOf(ele));
            // console.log('LayersPanel setList 更新 ---> i ---> ', store.objects.indexOf(ele), i);

            if (store.objects.indexOf(ele) !== i) {
              // store.setElementZIndex(ele.id, i);
              store.editor?.layerHandler.setElementZIndex(i, ele.id);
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
