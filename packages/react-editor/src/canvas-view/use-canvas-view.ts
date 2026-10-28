import { useRef, useSyncExternalStore } from 'react';
import { canvasView } from './canvas-view';
import type { CanvasSnapshot, LayerItem, LayersSlice, SelectionItem } from './canvas-view';

function useCanvasSlice<T>(selector: (snapshot: CanvasSnapshot) => T): T {
  const cache = useRef<{ snapshot: CanvasSnapshot; selected: T } | null>(null);

  const getSelection = () => {
    const snapshot = canvasView.getSnapshot();
    const cached = cache.current;
    if (cached && cached.snapshot === snapshot) return cached.selected;

    const selected = selector(snapshot);
    if (cached && Object.is(cached.selected, selected)) {
      cache.current = { snapshot, selected: cached.selected };
      return cached.selected;
    }
    cache.current = { snapshot, selected };
    return selected;
  };

  return useSyncExternalStore(canvasView.subscribe, getSelection, getSelection);
}

const selectSelection = (snapshot: CanvasSnapshot) => snapshot.selection;
const selectShapes = (snapshot: CanvasSnapshot) => snapshot.shapes;
const selectLayers = (snapshot: CanvasSnapshot) => snapshot.layers;
const selectAngle = (snapshot: CanvasSnapshot) => snapshot.selectionAngle;

/** 当前选区（不展开 group）。拖拽时这份会变，图层面板不订阅它。 */
export function useCanvasSelection(): readonly SelectionItem[] {
  return useCanvasSlice(selectSelection);
}

/** 选区展开 group 后的叶子。透明度和锁定读这里。 */
export function useCanvasShapes(): readonly SelectionItem[] {
  return useCanvasSlice(selectShapes);
}

/** 活动对象角度。单选是对象自己，多选是 ActiveSelection。 */
export function useCanvasAngle(): number {
  return useCanvasSlice(selectAngle);
}

/** 图层列表 + 高亮 id。拖拽过程中引用不变。 */
export function useCanvasLayers(): LayersSlice {
  return useCanvasSlice(selectLayers);
}

export type { LayerItem, SelectionItem };
