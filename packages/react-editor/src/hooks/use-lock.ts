import { useCallback } from 'react';
import type { StoreType } from '../model/store';
import { useSelection } from '../hooks';

export const useLock = ({ store }: { store: StoreType }) => {
  // 锁定命令作用于选区本身，组的锁定状态独立于其子元素。
  const { elements } = useSelection(store);

  return {
    disabled: elements.length === 0,
    lock: useCallback(() => {
      store.editor.commands.lockSelection();
    }, [store]),
    unlock: useCallback(() => {
      store.editor.commands.unlockSelection();
    }, [store]),
    locked: elements.length > 0 && elements.every(element => element.locked),
  };
};
