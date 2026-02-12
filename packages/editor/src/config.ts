import {
  starPath,
  circleData,
  triangleData,
  rightTriangleData,
  diamondPath,
  pentagonPath,
  hexagonPath,
  speechBubblePath,
} from '@/utils/figure-to-svg';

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
    name: '形状',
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
        path: 'M 0,50 A 100,50 0 1 1 200,50 A 100,50 0 1 1 0,50 Z',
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
    ],
  },
];
