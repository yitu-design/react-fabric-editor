import type { Editor } from '@ydesign/core/legacy';

/**
 * 工具栏 / 图层面板在渲染时读取的纯数据。
 * 几何数字取自 Fabric，但 React 不在 render 里读 FabricObject。
 */
export type SelectionItem = {
  id: string;
  type: string;
  name: string;
  text: string;
  left: number;
  top: number;
  width: number;
  height: number;
  angle: number;
  opacity: number;
  locked: boolean;
  visible: boolean;
  lockMovementX: boolean;
  lockRotation: boolean;
  isCropping: boolean;
  strokeWidth: number;
  /** null 表示对象上没有 strokeDashArray */
  strokeDash: string | null;
  rx: number;
  hasClip: boolean;
};

export type LayerItem = {
  id: string;
  name: string;
  type: string;
  text: string;
  visible: boolean;
  lockMovementX: boolean;
  /** 含 workarea 在内的 canvas.getObjects() 下标，图层排序沿用这个下标 */
  canvasIndex: number;
};

export type LayersSlice = {
  items: readonly LayerItem[];
  activeIds: readonly string[];
};

export type CanvasSnapshot = {
  selection: readonly SelectionItem[];
  /** 选区展开 group 后的叶子，对应原先的 selectedShapes */
  shapes: readonly SelectionItem[];
  /**
   * 当前活动对象的角度。多选时这是 ActiveSelection 的角度，
   * 和 selection[0]（第一个子对象）不是同一个数。
   */
  selectionAngle: number;
  layers: LayersSlice;
  publishes: number;
  lastEvent: string;
};

type CanvasObject = {
  id?: string;
  name?: string;
  type?: string;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  angle?: number;
  opacity?: number;
  locked?: boolean;
  visible?: boolean;
  lockMovementX?: boolean;
  lockRotation?: boolean;
  isCropping?: boolean;
  isGuideline?: boolean;
  text?: string;
  rx?: number;
  strokeWidth?: number;
  strokeDashArray?: number[] | null;
  clipPath?: unknown;
  getObjects?: () => CanvasObject[];
};

type EventTarget = {
  on(event: string, handler: () => void): void;
  off(event: string, handler: () => void): void;
};

type Listenable = EventTarget & {
  getObjects(): CanvasObject[];
  getActiveObject(): CanvasObject | undefined;
  getActiveObjects(): CanvasObject[];
};

const EMPTY_SELECTION: readonly SelectionItem[] = [];
const EMPTY_LAYERS: LayersSlice = { items: [], activeIds: [] };

const INITIAL_SNAPSHOT: CanvasSnapshot = {
  selection: EMPTY_SELECTION,
  shapes: EMPTY_SELECTION,
  selectionAngle: 0,
  layers: EMPTY_LAYERS,
  publishes: 0,
  lastEvent: '',
};

const LIVE_EVENTS = ['object:moving', 'object:scaling', 'object:rotating'] as const;

const STRUCTURE_EVENTS = [
  'object:added',
  'object:removed',
  'object:modified',
  'selection:created',
  'selection:updated',
  'selection:cleared',
  'text:changed',
] as const;

const EDITOR_EVENTS = ['object:modified', 'history:changed', 'textbox:modified'] as const;

function round(value: number | undefined, digits = 0) {
  const safe = value ?? 0;
  const scale = 10 ** digits;
  return Math.round(safe * scale) / scale;
}

function readItem(obj: CanvasObject): SelectionItem {
  return {
    id: obj.id ?? '',
    type: obj.type ?? '',
    name: obj.name ?? '',
    text: typeof obj.text === 'string' ? obj.text : '',
    left: round(obj.left),
    top: round(obj.top),
    width: round(obj.width),
    height: round(obj.height),
    angle: round(obj.angle),
    opacity: round(obj.opacity ?? 1, 3),
    locked: Boolean(obj.locked),
    visible: obj.visible !== false,
    lockMovementX: Boolean(obj.lockMovementX),
    lockRotation: Boolean(obj.lockRotation),
    isCropping: Boolean(obj.isCropping),
    strokeWidth: round(obj.strokeWidth),
    strokeDash: obj.strokeDashArray == null ? null : obj.strokeDashArray.join(','),
    rx: round(obj.rx),
    hasClip: Boolean(obj.clipPath),
  };
}

function sameSelectionItem(a: SelectionItem, b: SelectionItem) {
  return (
    a.id === b.id &&
    a.type === b.type &&
    a.name === b.name &&
    a.text === b.text &&
    a.left === b.left &&
    a.top === b.top &&
    a.width === b.width &&
    a.height === b.height &&
    a.angle === b.angle &&
    a.opacity === b.opacity &&
    a.locked === b.locked &&
    a.visible === b.visible &&
    a.lockMovementX === b.lockMovementX &&
    a.lockRotation === b.lockRotation &&
    a.isCropping === b.isCropping &&
    a.strokeWidth === b.strokeWidth &&
    a.strokeDash === b.strokeDash &&
    a.rx === b.rx &&
    a.hasClip === b.hasClip
  );
}

function sameLayerItem(a: LayerItem, b: LayerItem) {
  return (
    a.id === b.id &&
    a.name === b.name &&
    a.type === b.type &&
    a.text === b.text &&
    a.visible === b.visible &&
    a.lockMovementX === b.lockMovementX &&
    a.canvasIndex === b.canvasIndex
  );
}

function reuseList<T>(prev: readonly T[], next: readonly T[], same: (a: T, b: T) => boolean): readonly T[] {
  if (prev.length !== next.length) return next;
  let identical = true;
  const merged: T[] = [];
  for (let index = 0; index < next.length; index += 1) {
    if (same(prev[index], next[index])) {
      merged.push(prev[index]);
    } else {
      identical = false;
      merged.push(next[index]);
    }
  }
  return identical ? prev : merged;
}

function expandShapes(objects: readonly CanvasObject[]): CanvasObject[] {
  const leaves: CanvasObject[] = [];
  const walk = (obj: CanvasObject) => {
    if (obj.type === 'group' && typeof obj.getObjects === 'function') {
      for (const child of obj.getObjects()) walk(child);
      return;
    }
    leaves.push(obj);
  };
  for (const obj of objects) walk(obj);
  return leaves;
}

/**
 * Fabric 画布 → React 的只读快照。
 * 文档（页、撤销、选中 id）在本包的 MobX store。这里只服务 React 组件订阅。
 */
export class CanvasView {
  private editor: Editor | null = null;
  private canvas: Listenable | null = null;
  private snapshot: CanvasSnapshot = INITIAL_SNAPSHOT;
  private listeners = new Set<() => void>();
  private unbind: Array<() => void> = [];
  private frame = 0;
  private pendingEvent = '';

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.snapshot;

  attach(editor: Editor) {
    if (this.editor === editor) {
      this.refresh('attach');
      return;
    }
    this.detach();
    this.editor = editor;
    const canvas = editor.customCanvas.canvas as unknown as Listenable;
    this.canvas = canvas;

    for (const event of LIVE_EVENTS) {
      this.listen(canvas, event, () => this.schedule(event));
    }
    for (const event of STRUCTURE_EVENTS) {
      this.listen(canvas, event, () => this.refresh(event));
    }
    for (const event of EDITOR_EVENTS) {
      this.listen(editor, event, () => this.refresh(event));
    }

    this.refresh('attach');
  }

  detach() {
    if (this.frame) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
    const wasAttached = this.editor !== null || this.unbind.length > 0;
    for (const off of this.unbind) off();
    this.unbind = [];
    this.editor = null;
    this.canvas = null;
    this.pendingEvent = '';
    if (!wasAttached) return;
    this.snapshot = INITIAL_SNAPSHOT;
    this.emit();
  }

  /**
   * 命令没有发出 Fabric / editor 事件时，由调用方在改完对象后立刻刷新。
   * 例如 objectsHandler.update、setAngle。
   */
  refresh(reason = 'refresh') {
    if (!this.canvas) return;
    if (this.frame) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
    this.publish('structure', reason);
  }

  private schedule(event: string) {
    this.pendingEvent = event;
    if (this.frame || !this.canvas) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      const name = this.pendingEvent;
      this.pendingEvent = '';
      this.publish('live', name);
    });
  }

  private listen(target: EventTarget, event: string, handler: () => void) {
    target.on(event, handler);
    this.unbind.push(() => target.off(event, handler));
  }

  private publish(kind: 'live' | 'structure', event: string) {
    const canvas = this.canvas;
    if (!canvas) return;

    const active = canvas.getActiveObjects();
    const selection = reuseList(this.snapshot.selection, active.map(readItem), sameSelectionItem);
    const shapes = reuseList(this.snapshot.shapes, expandShapes(active).map(readItem), sameSelectionItem);
    const selectionAngle = round(canvas.getActiveObject()?.angle);

    let layers = this.snapshot.layers;
    if (kind === 'structure') {
      layers = this.readLayers(canvas, selection);
    }

    if (
      selection === this.snapshot.selection &&
      shapes === this.snapshot.shapes &&
      layers === this.snapshot.layers &&
      selectionAngle === this.snapshot.selectionAngle
    ) {
      return;
    }

    this.snapshot = {
      selection,
      shapes,
      selectionAngle,
      layers,
      publishes: this.snapshot.publishes + 1,
      lastEvent: event,
    };
    this.emit();
  }

  private readLayers(canvas: Listenable, selection: readonly SelectionItem[]): LayersSlice {
    const items: LayerItem[] = [];
    canvas.getObjects().forEach((obj, index) => {
      if (obj.id === 'workarea' || obj.isGuideline) return;
      items.push({
        id: obj.id ?? '',
        name: obj.name ?? '',
        type: obj.type ?? '',
        text: typeof obj.text === 'string' ? obj.text : '',
        visible: obj.visible !== false,
        lockMovementX: Boolean(obj.lockMovementX),
        canvasIndex: index,
      });
    });

    const stableItems = reuseList(this.snapshot.layers.items, items, sameLayerItem);
    const activeIds = selection.map(item => item.id);
    const sameIds =
      this.snapshot.layers.activeIds.length === activeIds.length &&
      this.snapshot.layers.activeIds.every((id, index) => id === activeIds[index]);
    const stableIds = sameIds ? this.snapshot.layers.activeIds : activeIds;

    if (stableItems === this.snapshot.layers.items && stableIds === this.snapshot.layers.activeIds) {
      return this.snapshot.layers;
    }
    return { items: stableItems, activeIds: stableIds };
  }

  private emit() {
    for (const listener of this.listeners) listener();
  }
}

export const canvasView = new CanvasView();
