import { StoreType } from '../model/store';
import { Button } from 'antd';
import { observer } from 'mobx-react-lite';

export const GroupButton = observer(({ store }: { store: StoreType }) => {
  // console.log('store.selectedElements ---> ', store.selectedElements);
  const isGroup = store.selectedElements.length > 1;
  const isUnGroup = 1 === store.selectedElements.length && 'group' === store.selectedElements[0]?.type;
  return (
    <>
      {isGroup && (
        <Button type="text" onClick={() => {}}>
          Group
        </Button>
      )}
      {isUnGroup && (
        <Button type="text" onClick={() => {}}>
          Ungroup
        </Button>
      )}
    </>
  );
});
