import { observer } from 'mobx-react-lite';

import { StoreType } from '../model/store';

export const LayersPanel = observer(({ store }: { store: StoreType }) => {
  const objects = store.objects.filter(item => item.id !== 'workarea');
  console.log('objects ---> LayersPanel', objects);
  return (
    <div style={{ height: '100%', overflow: 'auto' }}>
      <div style={{ height: 40, paddingTop: 5 }}>Elements on your active page:</div>
      <div>{objects.length === 0 ? <div>No elements on the page...</div> : null}</div>
    </div>
  );
});
