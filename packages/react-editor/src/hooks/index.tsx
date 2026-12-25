import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import {
  selectSelectionAngle,
  type DesignElement,
  type DesignPage,
  type EditorSnapshot,
  type HeadlessEditor,
  type CommandHandler,
  type EditorCommands,
} from '@ydesign/core/headless';

export * from './ui-config';
export * from './theme-scope';

const EditorContext = createContext<HeadlessEditor | null>(null);
/** 结构类型让无头绑定不依赖 React Store 或 Fabric。 */
export type EditorSource = { readonly editor: HeadlessEditor };

export interface EditorProviderProps {
  editor: HeadlessEditor;
  children: React.ReactNode;
}

export const EditorProvider: React.FC<EditorProviderProps> = ({ editor, children }) => {
  return <EditorContext.Provider value={editor}>{children}</EditorContext.Provider>;
};

export function useEditor(store?: EditorSource): HeadlessEditor {
  const context = useContext(EditorContext);
  const editor = store?.editor ?? context;
  if (!editor) {
    throw new Error('Pass a store or wrap this component in <EditorProvider>');
  }
  return editor;
}

/**
 * 基于 React useSyncExternalStore 的实例级状态切片订阅。
 * 切片值未变化时不触发组件重渲染。
 */
export function useEditorState<T>(selector: (state: EditorSnapshot) => T, store?: EditorSource): T {
  const editor = useEditor(store);
  // 在同一次渲染内缓存派生值；选择器闭包（如 pageId）改变时，即使快照未变也要重算。
  const read = useMemo(() => {
    let previous: EditorSnapshot | undefined;
    let value: T;
    return () => {
      const state = editor.getState();
      if (previous !== state) {
        value = selector(state);
        previous = state;
      }
      return value;
    };
  }, [editor, selector]);
  return useSyncExternalStore(editor.subscribe, read, read);
}

export function useCommand<Name extends keyof EditorCommands>(name: Name, store?: EditorSource): EditorCommands[Name] {
  const editor = useEditor(store);
  return useCallback(
    (...args: unknown[]) => (editor.commands[name] as CommandHandler)(...args),
    [editor, name]
  ) as EditorCommands[Name];
}

export function useActivePage(store?: EditorSource): DesignPage {
  return useEditorState(s => s.document.pages.find(p => p.id === s.session.activePageId)!, store);
}

/** 只订阅当前页的某个字段，如尺寸或背景。修改页内元素不会触发重渲染。 */
export function useActivePageValue<T>(selector: (page: DesignPage) => T, store?: EditorSource): T {
  return useEditorState(s => selector(s.document.pages.find(p => p.id === s.session.activePageId)!), store);
}

export function useLayers(store?: EditorSource): DesignElement[] {
  return useActivePageValue(page => page.children, store);
}

export function useOverlay(store?: EditorSource) {
  return useEditorState(s => s.session.overlay, store);
}

export function useViewport(store?: EditorSource) {
  return useEditorState(s => s.session.viewport, store);
}

function useSelectedElements(store?: EditorSource) {
  const selectionIds = useEditorState(s => s.session.selectionIds, store);
  const layers = useLayers(store);
  const elements = useMemo(() => {
    if (selectionIds.length === 0) return [] as DesignElement[];
    const byId = new Map(layers.map(element => [element.id, element]));
    return selectionIds
      .map(id => byId.get(id))
      .filter((el): el is DesignElement => Boolean(el));
  }, [selectionIds, layers]);
  return { selectionIds, elements };
}

export function useSelection(store?: EditorSource) {
  const { selectionIds, elements } = useSelectedElements(store);
  const angle = useEditorState(selectSelectionAngle, store);
  const select = useCommand('select', store);
  return { selectionIds, elements, angle, select };
}

export function useLeafSelection(store?: EditorSource) {
  const { elements } = useSelectedElements(store);
  return useMemo(() => {
    const leaves: DesignElement[] = [];
    function visit(element: DesignElement) {
      if (element.type === 'group') element.children.forEach(visit);
      else leaves.push(element);
    }
    elements.forEach(visit);
    return leaves;
  }, [elements]);
}

/** 只有显示实时几何的控件才按帧订阅预览。图层和样式面板始终读已提交的数据。 */
export function usePreviewSelection(store?: EditorSource) {
  const { elements } = useSelectedElements(store);
  const preview = useEditorState(s => s.preview, store);
  return useMemo(() => {
    if (!preview.active) return elements;
    const transforms = new Map(preview.transforms.map(t => [t.id, t]));
    return elements.map(element => {
      const transform = transforms.get(element.id);
      return transform ? { ...element, ...transform } : element;
    });
  }, [elements, preview]);
}

export function useHistory(store?: EditorSource) {
  const history = useEditorState(s => s.history, store);
  const undo = useCommand('undo', store);
  const redo = useCommand('redo', store);
  return { ...history, undo, redo };
}

export function usePages(store?: EditorSource) {
  // 显式标注，避免生成的声明引用本包未依赖的 @ydesign/schema
  const pages: DesignPage[] = useEditorState(s => s.document.pages, store);
  const activePageId = useEditorState(s => s.session.activePageId, store);
  const setActivePage = useCommand('setActivePage', store);
  const addPage = useCommand('addPage', store);
  const removePage = useCommand('removePage', store);
  const movePage = useCommand('movePage', store);
  return { pages, activePageId, setActivePage, addPage, removePage, movePage };
}

export interface EditorCanvasProps {
  store?: EditorSource;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * 轻量画布挂载容器：仅负责将容器 DOM 交给 editor.mount()。
 */
export const EditorCanvas: React.FC<EditorCanvasProps> = ({ store, className, style }) => {
  const editor = useEditor(store);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    return editor.mount(containerRef.current);
  }, [editor]);

  return <div ref={containerRef} data-yd-canvas="" className={className} style={style} />;
};
