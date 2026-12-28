import { GEOMETRY_EPSILON, normalizeAngle, type DesignElement } from '../models/schema';
import type { EditorSnapshot } from '../store/editor-store';

export interface Point {
  x: number;
  y: number;
}

export function getElementCenter(el: Pick<DesignElement, 'x' | 'y' | 'width' | 'height'>): Point {
  return {
    x: el.x + el.width / 2,
    y: el.y + el.height / 2,
  };
}

export function getGroupCenter(elements: readonly DesignElement[]): Point {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const el of elements) {
    minX = Math.min(minX, el.x);
    minY = Math.min(minY, el.y);
    maxX = Math.max(maxX, el.x + el.width);
    maxY = Math.max(maxY, el.y + el.height);
  }

  return {
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
  };
}

export function rotatePointAround(point: Point, center: Point, deltaDegrees: number): Point {
  const rad = (deltaDegrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

/**
 * 计算单选或多选旋转后的元素 patch 列表。
 * - 若所有选中元素均被锁定，返回空数组（不触发提交和历史）。
 * - 单选：仅更新 rotation（规范化到 [0, 360)），保持元素自身中心不动。
 * - 多选：绕所有未锁定选中元素的共同中心旋转 deltaAngle，保持各元素之间的相对角度。
 */
export function computeRotationPatches(
  selectedElements: readonly DesignElement[],
  targetAngle: number,
  currentGroupAngle = 0
): Array<{ id: string; x: number; y: number; rotation: number }> {
  const unlocked = selectedElements.filter(el => !el.locked);
  if (unlocked.length === 0) return [];

  const normalizedTarget = normalizeAngle(targetAngle);

  if (unlocked.length === 1) {
    const el = unlocked[0];
    if (Math.abs(normalizeAngle(el.rotation) - normalizedTarget) < GEOMETRY_EPSILON) {
      return [];
    }
    return [{ id: el.id, x: el.x, y: el.y, rotation: normalizedTarget }];
  }

  const delta = normalizedTarget - normalizeAngle(currentGroupAngle);
  if (Math.abs(delta) < GEOMETRY_EPSILON) {
    return [];
  }

  const center = getGroupCenter(unlocked);
  return unlocked.map(el => {
    const elCenter = getElementCenter(el);
    const rotatedCenter = rotatePointAround(elCenter, center, delta);
    return {
      id: el.id,
      x: rotatedCenter.x - el.width / 2,
      y: rotatedCenter.y - el.height / 2,
      rotation: normalizeAngle(el.rotation + delta),
    };
  });
}

/**
 * 选择器：从实例快照读取当前选区角度（单选为元素角度，多选为整体组角度，无选区返回 null）。
 * 工具栏直接订阅此选择器，无需手动 refresh()。
 */
export function selectSelectionAngle(state: EditorSnapshot): number | null {
  const { selectionIds, activePageId } = state.session;
  if (selectionIds.length === 0) return null;
  const page = state.document.pages.find(p => p.id === activePageId);
  if (!page) return null;

  const selected = selectionIds
    .map(id => page.children.find(el => el.id === id))
    .filter((el): el is DesignElement => Boolean(el));
  if (selected.length === 0) return null;

  if (selected.length === 1) {
    const preview = state.preview.active
      ? state.preview.transforms.find(t => t.id === selected[0].id)
      : undefined;
    return normalizeAngle(preview?.rotation ?? selected[0].rotation);
  }

  return normalizeAngle(state.session.selectionAngle ?? 0);
}
