import { useCallback } from 'react';
import type { StoreType } from '../model/store';
import { useSelection } from '../hooks';

export const useRemoveElement = ({ store }: { store: StoreType }) => {
  const { elements } = useSelection(store);
  const remove = useCallback(() => {
    const targets = elements.filter(element => !element.locked);
    if (!targets.length) return;
    // deleteSelection 删除整个选区；混选时先排除锁定项，仍只产生一条历史。
    const { commands } = store.editor;
    if (targets.length !== elements.length) commands.select(targets.map(element => element.id));
    commands.deleteSelection();
  }, [store, elements]);
  return { disabled: !elements.some(element => !element.locked), remove };
};
