import { useCallback } from 'react';
import { StoreType } from '../model/store';
import { useCanvasSelection } from '@/canvas-view';

export const useRemoveElement = ({ store }: { store: StoreType }) => {
  const selection = useCanvasSelection();
  const idsKey = selection
    .filter(item => !item.locked)
    .map(item => item.id)
    .join('\n');
  const remove = useCallback(() => {
    const ids = idsKey ? idsKey.split('\n') : [];
    if (ids.length) store.deleteElements(ids);
  }, [store, idsKey]);
  return { disabled: idsKey.length === 0, remove };
};
