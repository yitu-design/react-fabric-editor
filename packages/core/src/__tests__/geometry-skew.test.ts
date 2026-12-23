import { describe, expect, it } from 'vitest';
import {
  createEditor,
  exportLegacyDocument,
  getElementBounds,
  getElementCorners,
  importDocument,
  type GroupElement,
  type RectElement,
} from '../headless';

const cornersClose = (a: ReturnType<typeof getElementCorners>, b: ReturnType<typeof getElementCorners>) => {
  a.forEach((p, i) => {
    expect(b[i].x).toBeCloseTo(p.x, 3);
    expect(b[i].y).toBeCloseTo(p.y, 3);
  });
};

describe('斜切几何与解组', () => {
  it('斜切后的包围盒计入平行四边形的四个角', () => {
    const bounds = getElementBounds({
      x: 0,
      y: 0,
      width: 100,
      height: 50,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      skewX: 45,
    });
    expect(bounds.minX).toBeCloseTo(0 - 25, 3);
    expect(bounds.maxX).toBeCloseTo(100 + 25, 3);
    expect(bounds.minY).toBeCloseTo(0, 3);
    expect(bounds.maxY).toBeCloseTo(50, 3);
  });

  it('非等比缩放的组合解组后，旋转子元素的四个角保持不变', () => {
    const editor = createEditor({ width: 800, height: 600 });
    editor.commands.addRect({ id: 'r1', x: 100, y: 100, width: 120, height: 80, rotation: 35 });
    editor.commands.addRect({ id: 'r2', x: 280, y: 180, width: 90, height: 70 });
    editor.select(['r1', 'r2']);
    editor.commands.groupSelection('g1');
    editor.commands.updateElement('g1', { scaleX: 1.8, scaleY: 0.7, rotation: 20 });

    const group = editor.getState().document.pages[0].children[0] as GroupElement;
    const child = group.children.find(el => el.id === 'r1') as RectElement;
    // 子元素角点先在组坐标系中求出，再乘上组的变换
    const worldBefore = getElementCorners(child).map(p => {
      const cx = group.x + group.width / 2;
      const cy = group.y + group.height / 2;
      const lx = (p.x - group.width / 2) * group.scaleX;
      const ly = (p.y - group.height / 2) * group.scaleY;
      const rad = (group.rotation * Math.PI) / 180;
      return {
        x: cx + lx * Math.cos(rad) - ly * Math.sin(rad),
        y: cy + lx * Math.sin(rad) + ly * Math.cos(rad),
      };
    });
    editor.commands.ungroupSelection();
    const restored = editor.getState().document.pages[0].children.find(el => el.id === 'r1')!;
    expect(restored.skewX).toBeDefined();
    cornersClose(worldBefore, getElementCorners(restored));
  });

  it('组内直线解组后仍是直线，两端点位置不变', () => {
    const editor = createEditor({ width: 800, height: 600 });
    editor.commands.addLine({ id: 'l1', start: { x: 80, y: 80 }, end: { x: 180, y: 140 } });
    editor.commands.addRect({ id: 'r1', x: 220, y: 90, width: 60, height: 40 });
    editor.select(['l1', 'r1']);
    editor.commands.groupSelection('g1');
    editor.commands.updateElement('g1', { scaleX: 2, scaleY: 0.5, rotation: 15 });
    const group = editor.getState().document.pages[0].children[0] as GroupElement;
    const line = group.children.find(el => el.id === 'l1')!;
    const localEnds = getElementCorners(line);
    const map = (p: { x: number; y: number }) => {
      const cx = group.x + group.width / 2;
      const cy = group.y + group.height / 2;
      const lx = (p.x - group.width / 2) * group.scaleX;
      const ly = (p.y - group.height / 2) * group.scaleY;
      const rad = (group.rotation * Math.PI) / 180;
      return { x: cx + lx * Math.cos(rad) - ly * Math.sin(rad), y: cy + lx * Math.sin(rad) + ly * Math.cos(rad) };
    };
    const start = map({ x: (localEnds[0].x + localEnds[3].x) / 2, y: (localEnds[0].y + localEnds[3].y) / 2 });
    const end = map({ x: (localEnds[1].x + localEnds[2].x) / 2, y: (localEnds[1].y + localEnds[2].y) / 2 });

    editor.commands.ungroupSelection();
    const restored = editor.getState().document.pages[0].children.find(el => el.id === 'l1')!;
    expect(restored.type).toBe('line');
    expect(restored.skewX).toBeUndefined();
    const after = getElementCorners(restored);
    const afterStart = { x: (after[0].x + after[3].x) / 2, y: (after[0].y + after[3].y) / 2 };
    const afterEnd = { x: (after[1].x + after[2].x) / 2, y: (after[1].y + after[2].y) / 2 };
    expect(afterStart.x).toBeCloseTo(start.x, 3);
    expect(afterStart.y).toBeCloseTo(start.y, 3);
    expect(afterEnd.x).toBeCloseTo(end.x, 3);
    expect(afterEnd.y).toBeCloseTo(end.y, 3);
  });

  it('带斜切的元素可经 v2 JSON 与旧格式往返', () => {
    const editor = createEditor({ width: 400, height: 300 });
    editor.commands.addRect({ id: 'r1', x: 40, y: 50, width: 80, height: 40, rotation: 10 });
    editor.commands.updateElement('r1', { skewX: 18, scaleX: 1.2, scaleY: 0.8 });
    const json = editor.commands.exportJSON();
    const roundtrip = importDocument(JSON.parse(json)).document.pages[0].children[0] as RectElement;
    expect(roundtrip).toMatchObject({ skewX: 18, scaleX: 1.2, scaleY: 0.8, rotation: 10 });

    const legacy = exportLegacyDocument(editor.getState().document) as any;
    const obj = legacy.pages[0].objects.find((o: any) => o.id === 'r1');
    expect(obj.skewX).toBe(18);
    const imported = importDocument(legacy).document.pages[0].children[0] as RectElement;
    cornersClose(getElementCorners(roundtrip), getElementCorners(imported));
  });
});
