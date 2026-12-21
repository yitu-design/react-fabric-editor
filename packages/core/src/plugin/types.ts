import type { EditorDocument } from '../models/schema';
import type { ChangeSet, Renderer } from '../renderer/types';
import type { EditorSnapshot, EqualityFn, Selector, StoreListener } from '../store/editor-store';

export type CommandHandler = (...args: any[]) => any;

export interface CoreEvents extends Record<string, unknown> {
  'document:changed': {
    revision: number;
    source: ChangeSet['source'];
    changes: ChangeSet['changes'];
    previousDocument: EditorDocument;
    document: EditorDocument;
  };
  'selection:changed': { ids: readonly string[] };
  'viewport:changed': { zoom: number; x: number; y: number };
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
  registerCommand(name: string, handler: CommandHandler): () => void;
  on<Key extends keyof CoreEvents>(type: Key, listener: (payload: CoreEvents[Key]) => void): () => void;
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
