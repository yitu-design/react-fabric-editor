import { useCallback } from 'react';
import type { StoreType } from '../model/store';
import { useSelection } from '../hooks';

export const useDuplicateElement = ({ store }: { store: StoreType }) => {
  const { elements } = useSelection(store);
  const disabled = !elements.some(element => !element.locked);
  const duplicate = useCallback(() => {
    if (!disabled) store.editor.commands.duplicateSelection();
  }, [disabled, store]);

  return { disabled, duplicate };
};
