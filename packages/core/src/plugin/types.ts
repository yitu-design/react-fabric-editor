import type { DesignElement, DesignPage, EditorDocument, FontResource } from '../models/schema';
import type { ChangeSet, DocumentChange, Renderer, Viewport, WheelInput } from '../renderer/types';
import type { EditorSnapshot, EqualityFn, OverlayState, Selector, StoreListener } from '../store/editor-store';
import type { EditorCommands } from './commands';

export type { EditorCommands } from './commands';

export interface TransactionDraft {
  addElement(element: DesignElement, pageId?: string, index?: number): void;
  updateElement(id: string, patch: Partial<DesignElement>, pageId?: string): void;
  removeElement(id: string, pageId?: string): void;
  reorderElement(id: string, toIndex: number, pageId?: string): void;
  addPage(page: DesignPage, index?: number): void;
  updatePage(pageId: string, patch: Partial<Pick<DesignPage, 'width' | 'height' | 'background' | 'name'>>): void;
  removePage(pageId: string): void;
  movePage(fromIndex: number, toIndex: number): void;
  setDocumentSettings(settings: Pick<EditorDocument, 'unit' | 'dpi'>): void;
  setFonts(fonts: readonly FontResource[]): void;
}

export interface TransactionOptions {
  /** 相同 mergeKey 的连续提交会合并为一条历史（用于滑杆等连续输入） */
  mergeKey?: string;
}

export type CommandHandler = (...args: any[]) => any;
/** 内置和已声明的命令使用准确签名，其他名称不约束 */
export type CommandOf<Name extends string> = Name extends keyof EditorCommands ? EditorCommands[Name] : CommandHandler;

export interface CoreEvents extends Record<string, unknown> {
  'document:changed': {
    revision: number;
    source: ChangeSet['source'];
    changes: ChangeSet['changes'];
    previousDocument: EditorDocument;
    document: EditorDocument;
    mergeKey?: string;
  };
  'page:changed': { pageId: string };
  'selection:changed': { ids: readonly string[] };
  'viewport:changed': { zoom: number; x: number; y: number };
  /** 画布上的滚轮输入，由渲染器上报 */
  'input:wheel': WheelInput;
  /** 字体文件加载失败，文字以后备字体显示 */
  'font:error': { fontFamily: string; cause?: unknown };
  error: { message: string; cause?: unknown };
}

export interface PluginContext {
  readonly rendererName: string | null;
  getState(): EditorSnapshot;
  subscribe(listener: StoreListener): () => void;
  subscribe<T>(
    selector: Selector<T>,
    listener: (value: T, prevValue: T) => void,
    equalityFn?: EqualityFn<T>
  ): () => void;
  registerCommand<Name extends string>(name: Name, handler: CommandOf<Name>): () => void;
  /** 未注册的命令不执行，返回 undefined */
  executeCommand<Name extends string>(name: Name, ...args: Parameters<CommandOf<Name>>): ReturnType<CommandOf<Name>> | undefined;
  on<Key extends keyof CoreEvents>(type: Key, listener: (payload: CoreEvents[Key]) => void): () => void;
  transaction(fn: (tx: TransactionDraft) => void, options?: TransactionOptions): void;
  /**
   * 注册文档修正函数：在载入与每次提交前运行，修正传入的文档并返回对应的变更。
   * 页面字段和 `children` 可以直接赋值；元素与旧文档共享引用，须换成新对象，不能原地修改。
   * 修正与触发它的操作属于同一条历史。
   */
  registerNormalizer(normalize: (doc: EditorDocument) => DocumentChange[]): () => void;
  select(ids: readonly string[]): void;
  setActivePage(pageId: string): void;
  setViewport(viewport: Viewport): void;
  setOverlay(patch: Partial<OverlayState>): void;
  applyHistoryDocument(document: EditorDocument, canUndo: boolean, canRedo: boolean): void;
  setHistoryStatus(canUndo: boolean, canRedo: boolean): void;
  getRenderer(): Renderer | null;
}

export interface EditorPlugin {
  readonly name: string;
  readonly dependencies?: readonly string[];
  /** 若指定，仅允许在同名 Renderer 下安装（如 'fabric'） */
  readonly renderer?: string;
  setup(context: PluginContext): void | (() => void);
}

export function definePlugin<T extends EditorPlugin>(plugin: T): T {
  return plugin;
}
