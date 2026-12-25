import type { DrawTool } from '../models/draw';
import type { TextEditingState } from '../models/text';
import type { EditorDocument } from '../models/schema';
import type { TransformUpdate, Viewport } from '../renderer/types';

export interface GuideLine {
  id: string;
  axis: 'x' | 'y';
  position: number;
}

/** 标尺颜色，须为具体颜色值，不支持 CSS 变量 */
export interface RulerColors {
  background: string;
  border: string;
  text: string;
}

export interface OverlayState {
  showRuler: boolean;
  /** 未设置的颜色使用浅色默认值 */
  rulerColors?: Partial<RulerColors>;
  snapEnabled: boolean;
  guides: readonly GuideLine[];
  /** 当前正在进行图片裁剪的元素 ID（null/undefined 表示非裁剪态） */
  croppingElementId?: string | null;
  /** 当前正在使用的绘制工具（null/undefined 表示未在绘制） */
  drawing?: DrawTool | null;
  /** 正在编辑的文字及其选区（null/undefined 表示未在编辑文字） */
  textEditing?: TextEditingState | null;
}

export interface SessionState {
  activePageId: string;
  selectionIds: readonly string[];
  /** 多选时的整体选区角度（单选时直接读元素角度） */
  selectionAngle?: number;
  viewport: Viewport;
  tool: string;
  overlay?: OverlayState;
}

export type PreviewTransform = TransformUpdate;

export interface PreviewState {
  active: boolean;
  transforms: readonly PreviewTransform[];
}

export interface HistoryState {
  canUndo: boolean;
  canRedo: boolean;
}

export interface EditorSnapshot {
  readonly document: EditorDocument;
  readonly session: SessionState;
  readonly preview: PreviewState;
  readonly history: HistoryState;
  readonly revision: number;
}

export type StoreListener = (state: EditorSnapshot, prevState: EditorSnapshot) => void;
export type Selector<T> = (state: EditorSnapshot) => T;
export type EqualityFn<T> = (a: T, b: T) => boolean;

export class EditorStore {
  private state: EditorSnapshot;
  private listeners = new Set<StoreListener>();

  constructor(initial: EditorSnapshot) {
    this.state = initial;
  }

  public getState = (): EditorSnapshot => this.state;

  public setState(updater: (prev: EditorSnapshot) => EditorSnapshot): void {
    const prev = this.state;
    const next = updater(prev);
    if (Object.is(prev, next)) return;
    this.state = next;
    for (const listener of Array.from(this.listeners)) {
      listener(next, prev);
    }
  }

  public subscribe(listener: StoreListener): () => void;
  public subscribe<T>(
    selector: Selector<T>,
    listener: (value: T, prevValue: T) => void,
    equalityFn?: EqualityFn<T>
  ): () => void;
  public subscribe<T>(
    listenerOrSelector: StoreListener | Selector<T>,
    maybeListener?: (value: T, prevValue: T) => void,
    equalityFn: EqualityFn<T> = Object.is
  ): () => void {
    if (!maybeListener) {
      const listener = listenerOrSelector as StoreListener;
      this.listeners.add(listener);
      return () => {
        this.listeners.delete(listener);
      };
    }

    const selector = listenerOrSelector as Selector<T>;
    let lastSelected = selector(this.state);
    const wrapped: StoreListener = nextState => {
      const nextSelected = selector(nextState);
      if (!equalityFn(lastSelected, nextSelected)) {
        const prevSelected = lastSelected;
        lastSelected = nextSelected;
        maybeListener(nextSelected, prevSelected);
      }
    };

    this.listeners.add(wrapped);
    return () => {
      this.listeners.delete(wrapped);
    };
  }

  public clear(): void {
    this.listeners.clear();
  }
}
