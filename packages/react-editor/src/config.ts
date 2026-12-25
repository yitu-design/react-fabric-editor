import type { ShapeGeometry } from '@ydesign/core/headless';
import {
  circleData,
  rightTriangleData,
  starPath,
  diamondPath,
  pentagonPath,
  hexagonPath,
  speechBubblePath,
  crossPath,
} from '@/utils/figure-to-svg';
export interface PathPoolItem {
  viewBox: [number, number];
  path: string;
  /** `rect` 插入为矩形元素，圆角可调；其余插入为图形元素 */
  type?: 'rect';
  /** 矩形圆角，占短边的比例 */
  cornerRatio?: number;
  /** 参数化图形，插入后可继续调整边数、角数；不填时按 `path` 处理 */
  geometry?: ShapeGeometry;
  /** 默认宽高比，不填时取自 `viewBox` */
  aspect?: number;
}

export interface PathListItem {
  name: string;
  /** 标题的多语言键，不填时显示 `name` */
  labelKey?: string;
  children: PathPoolItem[];
}

/** 形状对应的 core 几何，用于插入、替换和图片蒙版 */
export const getShapeGeometry = ({ geometry, path, viewBox }: PathPoolItem): ShapeGeometry => geometry ?? { kind: 'path', d: path, viewBox };

export const PathShapeLibs: PathListItem[] = [
  {
    name: '基础',
    labelKey: 'sidePanel.shapeGroups.basic',
    children: [
      {
        viewBox: [200, 200],
        path: 'M 0 0 L 200 0 L 200 200 L 0 200 Z',
        type: 'rect',
      },
      {
        viewBox: [200, 200],
        path: circleData({ width: 200, height: 200 }),
        geometry: { kind: 'ellipse' },
      },
      {
        viewBox: [200, 200],
        path: 'M 0,100 A 100,50 0 1 1 200,100 A 100,50 0 1 1 0,100 Z',
        geometry: { kind: 'ellipse' },
        aspect: 2,
      },
      {
        viewBox: [200, 200],
        path: 'M 100 0 L 200 200 L 0 200 Z',
        geometry: { kind: 'polygon', sides: 3 },
      },
    ],
  },
  {
    name: '矩形',
    labelKey: 'sidePanel.shapeGroups.rect',
    children: [
      {
        viewBox: [200, 200],
        path: 'M 50 0 L 150 0 Q 200 0 200 50 L 200 150 Q 200 200 150 200 L 50 200 Q 0 200 0 150 L 0 50 Q 0 0 50 0 Z',
        type: 'rect',
        cornerRatio: 0.25,
      },
      {
        viewBox: [200, 200],
        path: 'M 0 150 L 0 0 L 150 0 L 200 50 L 200 200 L 50 200 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 200 L 0 0 L 150 0 L 200 50 L 200 200 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 50 L 50 0 L 150 0 L 200 50 L 200 200 L 0 200 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 0 L 150 0 Q 200 0 200 50 L 200 200 L 50 200 Q 0 200 0 150 L 0 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 0 L 150 0 Q 200 0 200 50 L 200 200 L 0 200 L 0 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 50 Q 0 0 50 0 L 150 0 Q 200 0 200 50 L 200 200 L 0 200 Z',
      },
    ],
  },
  {
    name: '常用形状',
    labelKey: 'sidePanel.shapeGroups.common',
    children: [
      {
        viewBox: [200, 200],
        path: starPath({ width: 200, height: 200 }),
        geometry: { kind: 'star', points: 5, innerRatio: 0.45 },
      },
      {
        viewBox: [200, 200],
        path: rightTriangleData({ width: 200, height: 200 }),
      },
      {
        viewBox: [200, 200],
        path: diamondPath({ width: 200, height: 200 }),
        geometry: { kind: 'polygon', sides: 4 },
      },
      {
        viewBox: [200, 200],
        path: pentagonPath({ width: 200, height: 200 }),
        geometry: { kind: 'polygon', sides: 5 },
      },
      {
        viewBox: [200, 200],
        path: hexagonPath({ width: 200, height: 200 }),
        geometry: { kind: 'polygon', sides: 6 },
      },
      {
        viewBox: [200, 200],
        path: speechBubblePath({ width: 200, height: 200 }),
      },
      {
        viewBox: [200, 200],
        path: crossPath({ width: 200, height: 200 }),
      },
      {
        viewBox: [200, 200],
        path: 'M 100 0 A 50 50 0 1 1 100 200 A 50 50 0 1 1 100 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 0 L 0 200 L 200 200 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 50 0 L 200 0 L 150 200 L 0 200 L 50 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 0 L 150 0 L 200 200 L 50 200 L 0 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 50 0 L 150 0 L 200 200 L 0 200 L 50 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 100 0 L 0 50 L 0 200 L 200 200 L 200 50 L 100 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 200 100 L 150 0 L 0 0 L 50 100 L 0 200 L 150 200 L 200 100 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 200 A 50 100 0 1 1 200 200 L 0 200 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 40 20 A 100 100 0 1 0 200 100 L 100 100 L 40 20 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 100 0 A 100 100 102 1 0 200 100 L 100 100 L 100 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 160 20 A 100 100 0 1 0 200 100 L 100 100 L 160 20 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 100 0 A 100 100 102 1 0 200 100 L 100 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 100 0 A 100 100 102 1 0 200 100 L 200 0 L 100 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 0 L 200 0 Q 200 200 0 200 L 0 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 60 0 L 140 0 L 200 60 L 200 140 L 140 200 L 60 200 L 0 140 L 0 60 L 60 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 75 0 L 125 0 L 175 25 L 200 75 L 200 125 L 175 175 L 125 200 L 75 200 L 25 175 L 0 125 L 0 75 L 25 25 L 75 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 150 0 A 50 100 0 1 1 150 200 L 0 200 L 0 0 L 150 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 50 0 A 25 50 0 1 0 50 200 L 150 200 A 25 50 0 1 0 150 0 L 50 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 150 0 A 50 100 0 1 1 150 200 L 0 200 A 50 100 0 0 0 0 0 L 150 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 200 0 L 200 200 L 0 200 L 0 100 L 200 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 0 L 200 100 L 200 200 L 0 200 L 0 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 200 0 L 100 0 L 0 100 L 0 200 L 200 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 50 0 L 150 0 L 150 50 L 200 50 L 200 150 L 150 150 L 150 200 L 50 200 L 50 150 L 0 150 L 0 50 L 50 50 L 50 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 0 L 0 200 L 200 200 L 200 140 L 60 140 L 60 0 L 0 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M0 0 L200 0 L200 200 L0 200 L0 0 Z M50 50 L50 150 L150 150 L150 50 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M0 100 A100 100 0 1 1 0 101 Z M150 100 A50 50 0 1 0 150 101 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 70 0 L 70 70 L 0 70 L 0 130 L 70 130 L 70 200 L 130 200 L 130 130 L 200 130 L 200 70 L 130 70 L 130 0 L 70 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 40 0 L 0 40 L 60 100 L 0 160 L 40 200 L 100 140 L 160 200 L 200 160 L 140 100 L 200 40 L 160 0 L 100 60 L 40 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 0 L 200 0 L 200 160 L 100 160 L 60 200 L 60 160 L 0 160 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 40 Q 0 0 40 0 L 160 0 Q 200 0 200 40 L 200 120 Q 200 160 160 160 L 100 160 L 60 200 L 60 160 L 40 160 Q 0 160 0 120 L 0 40 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 180 160 A 100 100 0 1 0 100 200 L 200 200 L 200 160 L 180 160 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 200 0 L 0 0 L 200 200 L 0 200 L 200 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 20 C 60 60 140 -40 200 20 L 200 180 C 140 140 60 240 0 180 L 0 20 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 20 C 40 -40 60 60 100 20 C 140 -40 160 60 200 20 L 200 180 C 140 240 160 140 100 180 C 40 240 60 140 0 180 L 0 20 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 100 0 Q 0 50 0 175 Q 100 225 200 175 Q 200 50 100 0 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 0 100 A 50 50 0 1 1 200 100 L 100 200 L 0 100 Z',
      },
      {
        viewBox: [200, 200],
        path: 'M 100 0 L 60 60 L 0 100 L 60 140 L 100 200 L 140 140 L 200 100 L 140 60 L 100 0 Z',
        geometry: { kind: 'star', points: 4, innerRatio: 0.566 },
      },
      {
        viewBox: [200, 200],
        path: 'M 100 0 L 80 40 L 20 20 L 40 80 L 0 100 L 40 120 L 20 180 L 80 160 L 100 200 L 120 160 L 180 180 L 160 120 L 200 100 L 160 80 L 180 20 L 120 40 L 100 0 Z',
      },
    ],
  },
];

export type LinePoint = '' | 'arrow' | 'dot';

export interface LinePoolItem {
  style: 'solid' | 'dashed';
  /** 起点和终点的样式 */
  points: [LinePoint, LinePoint];
}

export interface PresetLine {
  name: string;
  children: LinePoolItem[];
}

export const PathLineLibs: PresetLine[] = [
  {
    name: '直线',
    children: [
      { style: 'solid', points: ['', ''] },
      { style: 'dashed', points: ['', ''] },
      { style: 'solid', points: ['', 'arrow'] },
      { style: 'dashed', points: ['', 'arrow'] },
      { style: 'solid', points: ['', 'dot'] },
    ],
  },
];

// ========================================================================
export { setTranslations, getTranslations } from './utils/l10n';
