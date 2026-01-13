import { StoreType } from '../model/store';
import { Button } from '@/components/ui/button';
import { observer } from 'mobx-react-lite';

export const GroupButton = observer(({ store }: { store: StoreType }) => {
  // console.log('store.selectedElements ---> ', store.selectedElements);
  const isGroup = store.selectedElements.length > 1;
  const isUnGroup = 1 === store.selectedElements.length && 'group' === store.selectedElements[0]?.type;
  return (
    <>
      {isGroup && (
        <Button variant="ghost" size="sm" onClick={() => {}}>
          Group
        </Button>
      )}
      {isUnGroup && (
        <Button variant="ghost" size="sm" onClick={() => {}}>
          Ungroup
        </Button>
      )}
    </>
  );
});
