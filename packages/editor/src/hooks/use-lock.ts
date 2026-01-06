import { StoreType } from '@/model/store';
import { useCallback } from 'react';

export const useLock = ({ store }: { store: StoreType }) => {
  const l = store.selectedShapes.length > 0;
  const o = store.selectedShapes[0];
  const s = null == o ? void 0 : o.locked;

  console.log('l, s ---> ', l, o, s);

  return {
    disabled: !l,
    lock: useCallback(() => {
      store.editor?.lockHandler.lock();
    }, [s, store]),
    unlock: useCallback(() => {
      store.editor?.lockHandler.unlock();
    }, [s, store]),
    locked: s,
  };
};
