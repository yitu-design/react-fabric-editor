import { observer } from 'mobx-react-lite';
import { ReactSortable } from 'react-sortablejs';
import { useState } from 'react';
import { findIndex } from 'es-toolkit/compat';
import { Card } from 'antd';

import { StoreType } from '../model/store';
import { removeTags } from '@/utils/text';

const SortItem = observer(({ element, store }: { element: any; store: StoreType }) => {
  const [edit, setEdit] = useState(false);
  const selectIndex = findIndex(store.selectedElements, item => item.id === element.id) >= 0;
  const name = edit ? element.name || '' : element.name || removeTags(element.text) || `#${element.id || '空'}`;
  return (
    <Card
      className={selectIndex ? 'selected' : ''}
      style={{
        marginBottom: 6,
        backgroundColor: selectIndex ? 'rgb(0, 161, 255, 0.2)' : '',
      }}
      styles={{
        body: {
          padding: 15,
        },
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>{name}</div>
    </Card>
  );
});

export const LayersPanel = observer(({ store }: { store: StoreType }) => {
  const objects = store.objects.filter(item => item.id !== 'workarea');
  return (
    <div style={{ height: '100%', overflow: 'auto' }}>
      <div style={{ height: 40, paddingTop: 5 }}>Elements on your active page:</div>
      <div>{objects.length === 0 ? <div>No elements on the page...</div> : null}</div>
      <ReactSortable list={objects} direction="horizontal" setList={newState => {}}>
        {objects.map(item => (
          <SortItem key={item.id} element={item} store={store} />
        ))}
      </ReactSortable>
    </div>
  );
});
