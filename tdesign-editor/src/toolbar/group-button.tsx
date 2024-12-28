import { Button } from '@blueprintjs/core';
import React from 'react';
import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';
import { getName } from '../utils/l10n';

export const GroupButton = observer(({ store }: { store: StoreType }) => {
  const isGroup = store.selectedElements.length > 1;
  const isUnGroup = 1 === store.selectedElements.length && 'group' === store.selectedElements[0]?.type;

  return (
    <>
      {isGroup && (
        <Button
          minimal={true}
          style={{ marginLeft: 'auto' }}
          onClick={() => {
            store.groupElements(store.selectedElements);
          }}
        >
          {getName('toolbar.groupElements')}
        </Button>
      )}
      {isUnGroup && (
        <Button
          minimal={true}
          style={{ marginLeft: 'auto' }}
          onClick={() => {
            store.ungroupElements([store.selectedElements[0].id]);
          }}
        >
          {getName('toolbar.ungroupElements')}
        </Button>
      )}
    </>
  );
});
