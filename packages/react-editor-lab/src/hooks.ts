import { useSyncExternalStore } from 'react';
import type { EditorSnapshot } from '@ydesign/core';
import type { EditorStore } from './store';

export type EditorProps = { store: EditorStore };

/** 返回原始切片或基本值；不要在 selector 里每次创建新对象。 */
export function useEditorState<T>(store: EditorStore, select: (state: EditorSnapshot) => T): T {
  const read = () => select(store.editor.getState());
  return useSyncExternalStore(store.editor.subscribe, read, read);
}

export function useActivePage(store: EditorStore) {
  return useEditorState(store, s => s.document.pages.find(page => page.id === s.session.activePageId)!);
}

export function useSelection(store: EditorStore) {
  const page = useActivePage(store);
  const ids = useEditorState(store, s => s.session.selectionIds);
  return page.children.filter(element => ids.includes(element.id));
}
