import { StoreType } from '@/model/store';
import { useCallback } from 'react';
import { useCanvasShapes } from '@/canvas-view';

export const useLock = ({ store }: { store: StoreType }) => {
  const shapes = useCanvasShapes();
  const l = shapes.length > 0;
  const s = shapes[0]?.locked;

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
