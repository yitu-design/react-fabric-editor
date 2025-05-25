import React from 'react';
import { Tooltip, Button } from '@blueprintjs/core';
import { Lock, Unlock } from '@icon-park/react';
import { getName } from '../utils/l10n';
import { StoreType } from '../model/store';
import { observer } from 'mobx-react-lite';

export const LockButton = observer(({ store }: { store: StoreType }) => {
  const isElement = store.selectedShapes.length > 0;
  const element = store.selectedShapes[0];
  // console.log('element ---> ', element, element?.lockMovementX);
  const locked = null == element ? void 0 : element?.lockMovementX;
  // console.log('locked --->', locked);
  const IconLocked = locked ? (
    <Lock theme="outline" size="20" className="bp5-icon" />
  ) : (
    <Unlock theme="outline" size="20" className="bp5-icon" />
  );
  const text = locked ? getName('toolbar.lockedDescription') : getName('toolbar.unlockedDescription');

  return (
    <Tooltip content={text} position="bottom" disabled={!isElement}>
      <Button
        icon={IconLocked}
        variant="minimal"
        disabled={!isElement}
        onClick={() => {
          if (locked) {
            store.handler.lockHandlers.unLock();
          } else {
            store.handler.lockHandlers.lock();
          }
        }}
      ></Button>
    </Tooltip>
  );
});
