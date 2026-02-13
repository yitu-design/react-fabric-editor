import {
  circleData,
  triangleData,
  rightTriangleData,
  starPath,
  diamondPath,
  pentagonPath,
  hexagonPath,
  speechBubblePath,
  crossPath,
} from '@/utils/figure-to-svg';
import { XY } from '@ydesign/core';

export const enum ShapePathFormulasKeys {
  ROUND_RECT = 'roundRect',
  ROUND_RECT_DIAGONAL = 'roundRectDiagonal',
  ROUND_RECT_SINGLE = 'roundRectSingle',
  ROUND_RECT_SAMESIDE = 'roundRectSameSide',
  CUT_RECT_DIAGONAL = 'cutRectDiagonal',
  CUT_RECT_SINGLE = 'cutRectSingle',
  CUT_RECT_SAMESIDE = 'cutRectSameSide',
  MESSAGE = 'message',
  ROUND_MESSAGE = 'roundMessage',
  L = 'L',
  RING_RECT = 'ringRect',
  PLUS = 'plus',
  TRIANGLE = 'triangle',
  PARALLELOGRAM_LEFT = 'parallelogramLeft',
  PARALLELOGRAM_RIGHT = 'parallelogramRight',
  TRAPEZOID = 'trapezoid',
  BULLET = 'bullet',
  INDICATOR = 'indicator',
}

export interface PathPoolItem {
  viewBox: [number, number];
  path: string;
  special?: boolean;
  pathFormula?: ShapePathFormulasKeys;
  outlined?: boolean;
  type?: string;
}

export interface PathListItem {
  name: string;
  children: PathPoolItem[];
}

export const PathShapeLibs: PathListItem[] = [
  {
    name: '基础',
    children: [
      {
        viewBox: [200, 200],
        path: 'M 0 0 L 200 0 L 200 200 L 0 200 Z',
        type: 'rect',
      },
      {
        viewBox: [200, 200],
        path: circleData({ width: 200, height: 200 }),
        type: 'circle',
      },
      {
        viewBox: [200, 200],
        path: 'M 0,100 A 100,50 0 1 1 200,100 A 100,50 0 1 1 0,100 Z',
        type: 'ellipse',
      },
      {
        viewBox: [200, 200],
        path: 'M 100,50 L 200,150 L 0,150 Z',
        type: 'triangle',
      },
    ],
  },
  {
    name: '矩形',
    children: [
      {
        viewBox: [200, 200],
        path: 'M 50 0 L 150 0 Q 200 0 200 50 L 200 150 Q 200 200 150 200 L 50 200 Q 0 200 0 150 L 0 50 Q 0 0 50 0 Z',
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
    children: [
      {
        viewBox: [200, 200],
        path: starPath({ width: 200, height: 200 }),
      },
      {
        viewBox: [200, 200],
        path: triangleData({ width: 200, height: 200 }),
      },
      {
        viewBox: [200, 200],
        path: rightTriangleData({ width: 200, height: 200 }),
      },
      {
        viewBox: [200, 200],
        path: diamondPath({ width: 200, height: 200 }),
      },
      {
        viewBox: [200, 200],
        path: pentagonPath({ width: 200, height: 200 }),
      },
      {
        viewBox: [200, 200],
        path: hexagonPath({ width: 200, height: 200 }),
      },
      {
        viewBox: [200, 200],
        path: speechBubblePath({ width: 200, height: 200 }),
      },
      {
        viewBox: [200, 200],
        path: crossPath({ width: 200, height: 200 }),
      },
    ],
  },
];

export type LinePoint = '' | 'arrow' | 'dot';

export interface LinePoolItem {
  path: string;
  style: 'solid' | 'dashed';
  points: [LinePoint, LinePoint];
  data: XY[];
  isBroken?: boolean;
  isCurve?: boolean;
  isCubic?: boolean;
}

export interface PresetLine {
  name: string;
  children: LinePoolItem[];
}

export const LinePoolItems: LinePoolItem[] = [
  {
    path: 'M 0 0 L 20 20',
    style: 'solid',
    points: ['', ''],
    data: [
      { x: 0, y: 0 },
      { x: 200, y: 0 },
    ],
  },
];

export const PathLineLibs: PresetLine[] = [
  {
    name: '直线',
    children: [
      {
        path: 'M 0 0 L 20 20',
        style: 'solid',
        points: ['', ''],
        data: [
          { x: 0, y: 0 },
          { x: 200, y: 0 },
        ],
      },
      {
        path: 'M 0 0 L 20 20',
        style: 'dashed',
        points: ['', ''],
        data: [
          { x: 0, y: 0 },
          { x: 200, y: 0 },
        ],
      },
      {
        path: 'M 0 0 L 20 20',
        style: 'solid',
        points: ['', 'arrow'],
        data: [
          { x: 0, y: 0 },
          { x: 200, y: 0 },
        ],
      },
      {
        path: 'M 0 0 L 20 20',
        style: 'dashed',
        points: ['', 'arrow'],
        data: [
          { x: 0, y: 0 },
          { x: 200, y: 0 },
        ],
      },
      {
        path: 'M 0 0 L 20 20',
        style: 'solid',
        points: ['', 'dot'],
        data: [
          { x: 0, y: 0 },
          { x: 200, y: 0 },
        ],
      },
    ],
  },
  {
    name: '折线、曲线',
    children: [
      {
        path: 'M 0 0 L 0 20 L 20 20',
        style: 'solid',
        points: ['', 'arrow'],
        isBroken: true,
        data: [
          { x: 0, y: 0 },
          { x: 0, y: 100 },
          { x: 200, y: 100 },
        ],
      },
      {
        path: 'M 0 0 Q 0 20 20 20',
        style: 'solid',
        points: ['', 'arrow'],
        isCurve: true,
        data: [
          { x: 0, y: 0 },
          { x: 200, y: 0 },
        ],
      },
      {
        path: 'M 0 0 C 20 0 0 20 20 20',
        style: 'solid',
        points: ['', 'arrow'],
        isCubic: true,
        data: [
          { x: 0, y: 0 },
          { x: 200, y: 0 },
        ],
      },
    ],
  },
];
