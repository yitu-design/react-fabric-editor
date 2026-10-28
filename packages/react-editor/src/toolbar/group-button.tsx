import { StoreType } from '../model/store';
import { Button } from '@/components/ui/button';
import { observer } from 'mobx-react-lite';

import { translate } from '@/utils/l10n';
import { useCanvasSelection } from '@/canvas-view';

export const GroupButton = observer(({ store }: { store: StoreType }) => {
  const selection = useCanvasSelection();
  const isGroup = selection.length > 1;
  const isUnGroup = 1 === selection.length && 'group' === selection[0]?.type;
  return (
    <>
      {isGroup && (
        <Button
          variant="ghost"
          onClick={() => {
            store.editor?.objectsHandler.group();
          }}
        >
          {translate('toolbar.groupElements')}
        </Button>
      )}
      {isUnGroup && (
        <Button
          variant="ghost"
          onClick={() => {
            store.editor?.objectsHandler.ungroup();
          }}
        >
          {translate('toolbar.ungroupElements')}
        </Button>
      )}
    </>
  );
});
