import { useCallback } from 'react';
import { StoreType } from '../model/store';

export const useRemoveElement = ({ store }: { store: StoreType }) => {
  // const r = store.selectedElements;
  const r = store.selectedElements.filter(e => !e?.locked);
  const remove = useCallback(() => {
    store.deleteElements(r.map(e => e.id!));
  }, [store, r]);
  return { disabled: !r.length, remove };
};
