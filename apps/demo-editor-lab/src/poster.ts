import { createEmptyDocument, createShapeElement, createTextElement } from '@ydesign/core';

// 样稿完全由宿主提供。每一层都是可编辑的 v2 元素。
export const poster = createEmptyDocument({ width: 800, height: 640, background: '#fff5de' });
const ink = '#131b36';
const paper = '#fff5de';

function hill(id: string, name: string, y: number, fill: string, d: string) {
  return createShapeElement({
    id,
    name,
    x: 0,
    y,
    width: 800,
    height: 640 - y,
    fill,
    geometry: { kind: 'path', d, viewBox: [800, 640 - y] },
  });
}

poster.pages[0].children = [
  createShapeElement({
    id: 'sun',
    name: '落日',
    geometry: { kind: 'ellipse' },
    x: 486,
    y: 115,
    width: 278,
    height: 278,
    fill: '#ff5935',
  }),
  hill('ridge', '远山', 289, '#fdbb32', 'M0 170 Q180 220 410 112 T800 0 V351 H0 Z'),
  hill('wave', '蓝色声浪', 325, '#304fee', 'M0 0 C270 0 305 242 800 77 V315 H0 Z'),
  hill('shore', '海岸', 419, ink, 'M0 111 C390 230 470 0 800 0 V221 H0 Z'),
  createShapeElement({
    id: 'spark',
    name: '星光',
    x: 149,
    y: 364,
    width: 119,
    height: 119,
    fill: paper,
    geometry: { kind: 'star', points: 8, innerRatio: 0.28 },
  }),
  createShapeElement({
    id: 'spark-small',
    name: '小星光',
    x: 605,
    y: 460,
    width: 52,
    height: 52,
    fill: paper,
    geometry: { kind: 'star', points: 4, innerRatio: 0.3 },
  }),
  createTextElement({
    id: 'title',
    text: 'SOLAR\nSOUND',
    x: 34,
    y: 47,
    width: 445,
    fill: ink,
    fontFamily: 'Arial',
    fontWeight: 'bold',
    fontSize: 123,
    charSpacing: -38,
    lineHeight: 0.78,
  }),
  createTextElement({
    id: 'date',
    text: 'JUL 18 — 20',
    x: 508,
    y: 47,
    width: 250,
    textAlign: 'right',
    fontFamily: 'Arial',
    fontWeight: 'bold',
    fontSize: 26,
    fill: ink,
  }),
  createTextElement({
    id: 'footer',
    text: 'OPEN AIR MUSIC FESTIVAL',
    x: 40,
    y: 572,
    width: 520,
    fontFamily: 'Arial',
    fontWeight: 'bold',
    charSpacing: 60,
    fontSize: 24,
    fill: paper,
  }),
  createTextElement({
    id: 'year',
    text: '2026',
    x: 600,
    y: 572,
    width: 160,
    textAlign: 'right',
    fontFamily: 'Arial',
    fontWeight: 'bold',
    fontSize: 24,
    fill: paper,
  }),
];
