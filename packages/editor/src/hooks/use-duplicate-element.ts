import { StoreType } from '@/model/store';
import { useCallback } from 'react';

export const useDuplicateElement = ({ store }: { store: StoreType }) => {
  const s = store.selectedElements.length > 0;

  const duplicate = useCallback(() => {
    store.clone();
  }, [store]);

  return { disabled: !s, duplicate };
};
