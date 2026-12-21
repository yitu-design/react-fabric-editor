import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import {
  selectSelectionAngle,
  type DesignElement,
  type DesignPage,
  type EditorSnapshot,
  type HeadlessEditor,
} from '@ydesign/core/headless';

export * from './ui-config';
export * from './theme-scope';

const EditorContext = createContext<HeadlessEditor | null>(null);

export interface EditorProviderProps {
  editor: HeadlessEditor;
  children: React.ReactNode;
}

export const EditorProvider: React.FC<EditorProviderProps> = ({ editor, children }) => {
  return <EditorContext.Provider value={editor}>{children}</EditorContext.Provider>;
};

export function useEditor(): HeadlessEditor {
  const editor = useContext(EditorContext);
  if (!editor) {
    throw new Error('useEditor must be used within an <EditorProvider>');
  }
  return editor;
}

/**
 * 基于 React useSyncExternalStore 的实例级状态切片订阅。
 * 切片值未变化时不触发组件重渲染。
 */
export function useEditorState<T>(selector: (state: EditorSnapshot) => T): T {
  const editor = useEditor();
  const selectorRef = useRef(selector);
  selectorRef.current = selector;

  const cacheRef = useRef<{ state: EditorSnapshot; value: T } | null>(null);

  const subscribe = useCallback(
    (onStoreChange: () => void) => editor.subscribe(() => onStoreChange()),
    [editor]
  );

  const getSnapshot = useCallback(() => {
    const nextState = editor.getState();
    if (cacheRef.current && Object.is(cacheRef.current.state, nextState)) {
      return cacheRef.current.value;
    }
    const nextValue = selectorRef.current(nextState);
    cacheRef.current = { state: nextState, value: nextValue };
    return nextValue;
  }, [editor]);

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function useCommand<Args extends any[] = any[], Result = any>(name: string): (...args: Args) => Result {
  const editor = useEditor();
  return useCallback(
    (...args: Args) => {
      const fn = editor.commands[name];
      return fn(...args);
    },
    [editor, name]
  );
}

export function useSelection() {
  const selectionIds = useEditorState(s => s.session.selectionIds);
  const activePageId = useEditorState(s => s.session.activePageId);
  const pages = useEditorState(s => s.document.pages);
  const angle = useEditorState(selectSelectionAngle);
  const elements = useMemo(() => {
    if (selectionIds.length === 0) return [] as DesignElement[];
    const page = pages.find(p => p.id === activePageId);
    if (!page) return [] as DesignElement[];
    return selectionIds
      .map(id => page.children.find(el => el.id === id))
      .filter((el): el is DesignElement => Boolean(el));
  }, [selectionIds, activePageId, pages]);
  const select = useCommand<[readonly string[]], void>('select');

  return { selectionIds, elements, angle, select };
}

export function useHistory() {
  const history = useEditorState(s => s.history);
  const undo = useCommand<[], boolean>('undo');
  const redo = useCommand<[], boolean>('redo');
  return { ...history, undo, redo };
}

export function usePages() {
  const pages = useEditorState(s => s.document.pages);
  const activePageId = useEditorState(s => s.session.activePageId);
  const setActivePage = useCommand<[string], void>('setActivePage');
  const addPage = useCommand<[DesignPage, number?], void>('addPage');
  const removePage = useCommand<[string], void>('removePage');
  const movePage = useCommand<[number, number], void>('movePage');
  return { pages, activePageId, setActivePage, addPage, removePage, movePage };
}

export interface EditorCanvasProps {
  className?: string;
  style?: React.CSSProperties;
}

/**
 * 轻量画布挂载容器：仅负责将容器 DOM 交给 editor.mount()，不依赖全局 canvasView。
 */
export const EditorCanvas: React.FC<EditorCanvasProps> = ({ className, style }) => {
  const editor = useEditor();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    return editor.mount(containerRef.current);
  }, [editor]);

  return <div ref={containerRef} data-yd-canvas="" className={className} style={style} />;
};
