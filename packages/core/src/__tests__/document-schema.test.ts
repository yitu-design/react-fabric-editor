import { describe, expect, it } from 'vitest';
import {
  SCHEMA_VERSION,
  createEditor,
  importDocument,
  type EditorDocument,
  type GroupElement,
  type ImageElement,
  type LineElement,
  type RectElement,
  type ShapeElement,
  type TextElement,
} from '../headless';

describe('v1.0.0 文档格式定稿', () => {
  it('完整文档经 exportJSON / importJSON 往返后字段保持不变', () => {
    const editor = createEditor({ width: 640, height: 480 });
    editor.commands.updatePage({
      background: { type: 'linear', angle: 90, stops: [{ offset: 0, color: '#fff' }, { offset: 1, color: '#000' }] },
    });
    editor.commands.addRect({
      id: 'r1',
      x: 10,
      y: 20,
      width: 100,
      height: 50,
      fill: '#f00',
      stroke: '#000',
      strokeWidth: 2,
      strokeDash: [2, 1],
      rx: 4,
      ry: 4,
    });
    editor.commands.updateElement('r1', { rotation: 15, skewX: 12, shadow: { color: '#000', blur: 4, offsetX: 1, offsetY: 2 } });
    editor.commands.addShape({
      id: 's1',
      geometry: { kind: 'star', points: 5, innerRatio: 0.45 },
      x: 140,
      y: 20,
      width: 80,
      height: 80,
      fill: '#0f0',
    });
    editor.commands.addLine({ id: 'l1', start: { x: 20, y: 120 }, end: { x: 120, y: 160 }, startMarker: 'circle', endMarker: 'arrow' });
    editor.commands.addText({
      id: 't1',
      x: 20,
      y: 200,
      text: '你好',
      styles: [{ start: 0, end: 1, style: { fill: '#00f', fontWeight: 'bold' } }],
    });
    editor.commands.addImage({
      id: 'i1',
      src: 'preview.png',
      originalSrc: 'original.png',
      x: 200,
      y: 180,
      width: 120,
      height: 80,
    });
    editor.commands.updateElement('i1', {
      crop: { x: 10, y: 8, width: 100, height: 70 },
      mask: { kind: 'ellipse' },
      filters: [{ type: 'Blur', blur: 0.4 }],
      rx: 12,
      ry: 12,
      strokeAlign: 'outside',
    });
    editor.commands.updateElement('r1', { strokeAlign: 'inside' });
    editor.commands.addRect({ id: 'r2', x: 360, y: 40, width: 60, height: 40, fill: '#00f' });
    editor.select(['s1', 'r2']);
    editor.commands.groupSelection('g1');
    editor.commands.addFont({ fontFamily: 'Demo Sans', url: 'https://example.com/demo.woff2' });

    const json = editor.commands.exportJSON({ pretty: false });
    const parsed = JSON.parse(json) as EditorDocument;
    expect(parsed.schemaVersion).toBe(SCHEMA_VERSION);
    expect(parsed.pages).toHaveLength(1);
    expect(parsed.fonts[0]).toMatchObject({ fontFamily: 'Demo Sans' });

    const page = parsed.pages[0];
    const rect = page.children.find(el => el.id === 'r1') as RectElement;
    const group = page.children.find(el => el.id === 'g1') as GroupElement;
    const line = page.children.find(el => el.id === 'l1') as LineElement;
    const text = page.children.find(el => el.id === 't1') as TextElement;
    const image = page.children.find(el => el.id === 'i1') as ImageElement;
    expect(rect).toMatchObject({ type: 'rect', skewX: 12, strokeDash: [2, 1], rx: 4, strokeAlign: 'inside' });
    expect((group.children.find(el => el.id === 's1') as ShapeElement).geometry).toEqual({ kind: 'star', points: 5, innerRatio: 0.45 });
    expect(line).toMatchObject({ type: 'line', height: 0, startMarker: 'circle', endMarker: 'arrow' });
    expect(text.styles).toEqual([{ start: 0, end: 1, style: { fill: '#00f', fontWeight: 'bold' } }]);
    expect(image).toMatchObject({
      originalSrc: 'original.png',
      crop: { x: 10, y: 8, width: 100, height: 70 },
      mask: { kind: 'ellipse' },
      filters: [{ type: 'Blur', blur: 0.4 }],
      rx: 12,
      ry: 12,
      strokeAlign: 'outside',
    });

    const loaded = importDocument(parsed).document;
    expect(loaded).toEqual(parsed);

    const again = createEditor();
    again.commands.importJSON(json);
    expect(again.toJSON()).toEqual(editor.toJSON());
  });

  it('读取时保留未知字段，主版本不是 2 时拒绝加载', () => {
    const editor = createEditor({ width: 200, height: 100 });
    editor.commands.addRect({ id: 'r1', x: 0, y: 0, width: 20, height: 10, fill: '#000' });
    const doc = editor.toJSON() as EditorDocument & { pages: Array<{ children: Array<Record<string, unknown>> }> };
    doc.pages[0].children[0].futureFlag = true;
    expect((importDocument(doc).document.pages[0].children[0] as RectElement & { futureFlag?: boolean }).futureFlag).toBe(true);
    expect(() => importDocument({ ...doc, schemaVersion: '3.0.0' })).toThrow(/schemaVersion/);
  });

  it('读取 2.0.0 文件时保持原版本，缺省描边位置按类型解释', () => {
    const loaded = importDocument({
      schemaVersion: '2.0.0',
      fonts: [],
      pages: [
        {
          id: 'p1',
          width: 100,
          height: 100,
          background: '#fff',
          children: [
            { id: 'r1', type: 'rect', x: 0, y: 0, width: 10, height: 10, rotation: 0, scaleX: 1, scaleY: 1, opacity: 1, visible: true, locked: false, fill: '#000' },
            { id: 'i1', type: 'image', src: 'a.png', x: 0, y: 0, width: 10, height: 10, rotation: 0, scaleX: 1, scaleY: 1, opacity: 1, visible: true, locked: false },
          ],
        },
      ],
    }).document;
    expect(loaded.schemaVersion).toBe('2.0.0');
    expect(loaded.pages[0].children[0]).not.toHaveProperty('strokeAlign');
    expect(loaded.pages[0].children[1]).not.toHaveProperty('rx');
  });
});
