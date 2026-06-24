import { StoreType } from '../model/store';
import { Button } from '@ydesign/ui-react';
import { observer } from 'mobx-react-lite';

import { translate } from '@/utils/l10n';

export const GroupButton = observer(({ store }: { store: StoreType }) => {
  const isGroup = store.selectedElements.length > 1;
  const isUnGroup = 1 === store.selectedElements.length && 'group' === store.selectedElements[0]?.type;
  return (
    <>
      {isGroup && (
        <Button
          variant="ghost"
          tone="neutral"
          size="md"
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
          tone="neutral"
          size="md"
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
