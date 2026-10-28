import { StoreType } from '@/model/store';
import { useCallback } from 'react';
import { useCanvasSelection } from '@/canvas-view';

export const useDuplicateElement = ({ store }: { store: StoreType }) => {
  const selection = useCanvasSelection();
  const s = selection.length > 0; // 是否有选择
  const l = selection.every(e => e.locked); // 是否全部锁定
  const r = !s || l;
  const duplicate = useCallback(() => {
    store.clone();
  }, [store]);

  return { disabled: r, duplicate };
};
