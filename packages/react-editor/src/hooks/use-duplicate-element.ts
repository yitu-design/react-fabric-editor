import { StoreType } from '@/model/store';
import { useCallback } from 'react';

export const useDuplicateElement = ({ store }: { store: StoreType }) => {
  const s = store.selectedElements.length > 0; // 是否有选择
  const l = store.selectedElements.every(e => !0 === e?.locked); // 是否有锁定
  const r = !s || l;
  const duplicate = useCallback(() => {
    store.clone();
  }, [store]);

  return { disabled: r, duplicate };
};
