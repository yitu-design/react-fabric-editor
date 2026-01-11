import { StoreType } from '@/model/store';
import { useCallback } from 'react';

export const useLock = ({ store }: { store: StoreType }) => {
  const l = store.selectedShapes.length > 0;
  const o = store.selectedShapes[0];
  const s = o?.locked;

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
