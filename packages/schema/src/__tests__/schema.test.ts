import { describe, expect, it } from 'vitest';
import {
  SCHEMA_VERSION,
  designJsonSchema,
  normalizeDesign,
  parseDesign,
  validateDesign,
  type DesignDocument,
} from '../index';

function completeDocument(): DesignDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    pages: [
      {
        id: 'page-1',
        name: 'Page 1',
        width: 1080,
        height: 1080,
        background: '#ffffff',
        children: [
          {
            id: 'r1',
            type: 'rect',
            x: 10,
            y: 20,
            width: 100,
            height: 50,
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
            opacity: 1,
            visible: true,
            locked: false,
            fill: '#2563eb',
            stroke: '#111827',
            strokeWidth: 2,
            strokeAlign: 'inside',
            rx: 8,
            ry: 8,
          },
          {
            id: 's1',
            type: 'shape',
            x: 140,
            y: 20,
            width: 80,
            height: 80,
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
            opacity: 1,
            visible: true,
            locked: false,
            geometry: { kind: 'star', points: 5, innerRatio: 0.45 },
            fill: '#22c55e',
          },
          {
            id: 'l1',
            type: 'line',
            x: 20,
            y: 120,
            width: 160,
            height: 0,
            rotation: 15,
            scaleX: 1,
            scaleY: 1,
            opacity: 1,
            visible: true,
            locked: false,
            stroke: '#000000',
            strokeWidth: 4,
            endMarker: 'arrow',
          },
          {
            id: 't1',
            type: 'text',
            x: 20,
            y: 200,
            width: 240,
            height: 44,
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
            opacity: 1,
            visible: true,
            locked: false,
            text: '你好',
            fontFamily: 'sans-serif',
            fontSize: 32,
            fill: '#111827',
          },
          {
            id: 'i1',
            type: 'image',
            x: 200,
            y: 180,
            width: 120,
            height: 80,
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
            opacity: 1,
            visible: true,
            locked: false,
            src: 'preview.png',
            mask: { kind: 'ellipse' },
            stroke: '#000000',
            strokeWidth: 2,
          },
          {
            id: 'g1',
            type: 'group',
            x: 360,
            y: 40,
            width: 60,
            height: 40,
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
            opacity: 1,
            visible: true,
            locked: false,
            children: [
              {
                id: 'r2',
                type: 'rect',
                x: 0,
                y: 0,
                width: 60,
                height: 40,
                rotation: 0,
                scaleX: 1,
                scaleY: 1,
                opacity: 1,
                visible: true,
                locked: false,
                fill: '#0000ff',
              },
            ],
          },
          {
            id: 'u1',
            type: 'unknown',
            x: 0,
            y: 0,
            width: 10,
            height: 10,
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
            opacity: 1,
            visible: true,
            locked: false,
            originalType: 'video',
            raw: { type: 'video', src: 'a.mp4' },
          },
        ],
      },
    ],
    fonts: [{ fontFamily: 'Demo Sans', url: 'https://example.com/demo.woff2' }],
    unit: 'px',
    dpi: 72,
    custom: null,
  };
}

describe('@ydesign/schema', () => {
  it('完整 v2 文档可通过 canonical 校验', () => {
    const result = validateDesign(completeDocument(), { mode: 'canonical' });
    expect(result.success).toBe(true);
    expect(parseDesign(completeDocument()).schemaVersion).toBe('2.1.0');
  });

  it('canonical 能指出 AI 常见缺字段路径', () => {
    const broken = completeDocument() as unknown as Record<string, unknown>;
    const pages = broken.pages as Array<{ children: Array<Record<string, unknown>> }>;
    delete pages[0].children[0].fill;
    delete (broken.pages as Array<Record<string, unknown>>)[0].background;

    const result = validateDesign(broken, { mode: 'canonical' });
    expect(result.success).toBe(false);
    if (result.success) return;
    const paths = result.issues.map(issue => issue.path);
    expect(paths.some(path => path.includes('background'))).toBe(true);
    expect(paths.some(path => path.includes('fill') || path.includes('children'))).toBe(true);
  });

  it('lenient 接受 2.0.0、省略缺省字段，并保留未知字段', () => {
    const loaded = parseDesign(
      {
        schemaVersion: '2.0.0',
        extraRoot: true,
        pages: [
          {
            id: 'p1',
            width: 100,
            height: 100,
            background: '#fff',
            children: [
              {
                id: 'r1',
                type: 'rect',
                x: 0,
                y: 0,
                width: 10,
                height: 10,
                fill: '#000',
                futureFlag: true,
              },
            ],
          },
        ],
      },
      { mode: 'lenient' }
    );

    expect(loaded.schemaVersion).toBe('2.0.0');
    expect((loaded as DesignDocument & { extraRoot?: boolean }).extraRoot).toBe(true);
    expect((loaded.pages[0].children[0] as { futureFlag?: boolean }).futureFlag).toBe(true);
    expect(loaded.pages[0].children[0]).not.toHaveProperty('rotation');
  });

  it('normalizeDesign 只补文档缺省值', () => {
    const normalized = normalizeDesign(
      parseDesign(
        {
          schemaVersion: '2.1.0',
          pages: [
            {
              id: 'p1',
              width: 100,
              height: 80,
              background: '#fff',
              children: [{ id: 'r1', type: 'rect', x: 1, y: 2, width: 3, height: 4, fill: '#000' }],
            },
          ],
        },
        { mode: 'lenient' }
      )
    );

    expect(normalized.fonts).toEqual([]);
    expect(normalized.unit).toBe('px');
    expect(normalized.dpi).toBe(72);
    expect(normalized.custom).toBeNull();
    expect(normalized.pages[0].children[0]).toMatchObject({
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      opacity: 1,
      visible: true,
      locked: false,
    });
  });

  it('JSON Schema 覆盖全部元素类型和关键字段说明', () => {
    const dumped = JSON.stringify(designJsonSchema);
    for (const token of ['rect', 'shape', 'line', 'text', 'image', 'group', 'unknown', 'strokeAlign', 'schemaVersion']) {
      expect(dumped).toContain(token);
    }
    expect(dumped).toContain('左上角');
    expect(dumped).toContain('不提供圆角');
    expect(dumped).toContain('蒙版');
  });
});
