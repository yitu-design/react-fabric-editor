import { describe, it, expect } from 'vitest';
import {
  YDESIGN_DOCUMENT_KIND,
  YDESIGN_DOCUMENT_VERSION,
  parseDocumentInput,
  templateFromPageRecord,
  pageRecordFromSnapshot,
  pageRecordForExport,
  pagesFromParsedInput,
  singleTemplateFromParsedInput,
  fontsFromParsedInput,
  resolvePageThumbnail,
  type DesignDocument,
  type LegacyYdesignDocument,
  type PageSnapshot,
} from '../document';
import {
  createDocumentHistoryEntry,
  pushUnifiedHistory,
  stripCanvasHistoryMarkersForPage,
  type UnifiedHistoryItem,
} from '../history';

function makeWorkarea(width = 1080, height = 1080, fill: string = '#ffffff') {
  return {
    id: 'workarea',
    name: 'workarea',
    type: 'rect',
    version: '6.9.1',
    left: 0,
    top: 0,
    width,
    height,
    fill,
  };
}

describe('P0 文档兼容基线：parseDocumentInput 与转换规则', () => {
  it('识别单页 ITemplate（objects[]）', () => {
    const singlePage = {
      version: '6.9.1',
      objects: [
        makeWorkarea(800, 600, '#f5f5f5'),
        { id: 'rect-1', type: 'rect', left: 10, top: 20, width: 100, height: 50, fill: '#000' },
      ],
    };

    const parsed = parseDocumentInput(singlePage);
    expect(parsed).not.toBeNull();
    expect(parsed?.kind).toBe('template');
    if (parsed?.kind === 'template') {
      expect(parsed.template.objects).toHaveLength(2);
    }
    expect(fontsFromParsedInput(parsed!)).toEqual([]);
  });

  it('识别多页 DesignDocument（pages[]）', () => {
    const doc: DesignDocument = {
      width: 1080,
      height: 1920,
      fonts: [{ fontFamily: 'Inter' }],
      activePageId: 'p2',
      unit: 'px',
      dpi: 72,
      custom: { source: 'test' },
      pages: [
        {
          id: 'p1',
          name: '封面',
          width: 1080,
          height: 1920,
          background: '#ffffff',
          thumbnail: 'data:image/png;base64,page1',
          objects: [makeWorkarea(1080, 1920, '#ffffff')],
        },
        {
          id: 'p2',
          name: '内页',
          width: 1080,
          height: 1920,
          background: '#111111',
          thumb: 'data:image/png;base64,page2-legacy-thumb',
          objects: [makeWorkarea(1080, 1920, '#111111')],
        },
      ],
    };

    const parsed = parseDocumentInput(doc);
    expect(parsed?.kind).toBe('document');
    expect(fontsFromParsedInput(parsed!)).toEqual([{ fontFamily: 'Inter' }]);
    expect(resolvePageThumbnail(doc.pages[0])).toBe('data:image/png;base64,page1');
    expect(resolvePageThumbnail(doc.pages[1])).toBe('data:image/png;base64,page2-legacy-thumb');
  });

  it('兼容旧版 ydesign-document + scenes[] 信封', () => {
    const legacy: LegacyYdesignDocument = {
      version: YDESIGN_DOCUMENT_VERSION,
      kind: YDESIGN_DOCUMENT_KIND,
      activeSceneId: 's2',
      fonts: [{ fontFamily: 'Roboto' }],
      scenes: [
        {
          id: 's1',
          name: 'Scene 1',
          width: 600,
          height: 800,
          thumbnail: 'thumb-1',
          data: { version: '6.9.1', objects: [makeWorkarea(600, 800, '#fff')] as any, clipPath: undefined as any },
        },
        {
          id: 's2',
          name: 'Scene 2',
          width: 600,
          height: 800,
          thumbnail: 'thumb-2',
          data: { version: '6.9.1', objects: [makeWorkarea(600, 800, '#eee')] as any, clipPath: undefined as any },
        },
      ],
    };

    const parsed = parseDocumentInput(legacy);
    expect(parsed?.kind).toBe('document');
    if (parsed?.kind === 'document') {
      expect(parsed.doc.activePageId).toBe('s2');
      expect(parsed.doc.pages).toHaveLength(2);
      expect(parsed.doc.pages[0].id).toBe('s1');
      expect(parsed.doc.pages[1].thumbnail).toBe('thumb-2');
      expect(parsed.doc.fonts).toEqual([{ fontFamily: 'Roboto' }]);
    }
  });

  it('识别仅有 pages[] 的宽松对象，非法输入返回 null', () => {
    const loose = {
      pages: [{ id: 'p1', width: 500, height: 400, objects: [] }],
    };
    const parsed = parseDocumentInput(loose);
    expect(parsed?.kind).toBe('document');
    if (parsed?.kind === 'document') {
      expect(parsed.doc.width).toBe(1080);
      expect(parsed.doc.activePageId).toBe('p1');
    }

    expect(parseDocumentInput(null)).toBeNull();
    expect(parseDocumentInput({})).toBeNull();
    expect(parseDocumentInput({ pages: [] })).toBeNull();
  });

  it('空白页缺少 workarea 时自动补全锁定的 workarea rect，且不修改原入参', () => {
    const rawPage = {
      id: 'empty-page',
      width: 900,
      height: 500,
      background: '#fafafa',
      objects: [{ id: 't1', type: 'textbox', text: 'Hello' }],
    };
    const snapshotBefore = JSON.stringify(rawPage);

    const template = templateFromPageRecord(rawPage, 1080, 1080);
    expect(JSON.stringify(rawPage)).toBe(snapshotBefore);
    expect(template.objects).toHaveLength(2);
    expect((template.objects[0] as any).id).toBe('workarea');
    expect((template.objects[0] as any).width).toBe(900);
    expect((template.objects[0] as any).height).toBe(500);
    expect((template.objects[0] as any).fill).toBe('#fafafa');
    expect((template.objects[0] as any).selectable).toBe(false);
  });

  it('pageRecordForExport 省略 name 和 thumbnail；pageRecordFromSnapshot 保留它们', () => {
    const snapshot: PageSnapshot = {
      id: 'p1',
      name: '首页',
      width: 800,
      height: 600,
      thumbnail: 'data:image/png;base64,abc',
      data: {
        version: '6.9.1',
        objects: [makeWorkarea(1200, 900, '#222222')] as any,
        clipPath: undefined as any,
      },
    };

    const draftRecord = pageRecordFromSnapshot(snapshot);
    expect(draftRecord.name).toBe('首页');
    expect(draftRecord.thumbnail).toBe('data:image/png;base64,abc');
    expect(draftRecord.width).toBe(1200);
    expect(draftRecord.height).toBe(900);
    expect(draftRecord.background).toBe('#222222');

    const exportRecord = pageRecordForExport(snapshot);
    expect('name' in exportRecord).toBe(false);
    expect('thumbnail' in exportRecord).toBe(false);
    expect(exportRecord.width).toBe(1200);
    expect(exportRecord.height).toBe(900);
    expect(exportRecord.background).toBe('#222222');
  });

  it('pagesFromParsedInput 支持重新生成 ID 避免追加冲突；singleTemplateFromParsedInput 取活动页', () => {
    const doc: DesignDocument = {
      width: 1000,
      height: 1000,
      fonts: [],
      activePageId: 'p2',
      pages: [
        { id: 'p1', width: 1000, height: 1000, background: '#111', objects: [makeWorkarea(1000, 1000, '#111')] },
        { id: 'p2', width: 1000, height: 1000, background: '#222', objects: [makeWorkarea(1000, 1000, '#222')] },
      ],
    };
    const parsed = parseDocumentInput(doc)!;

    const appended = pagesFromParsedInput(parsed, { regenerateIds: true, startNameIndex: 3 });
    expect(appended).toHaveLength(2);
    expect(appended[0].id).not.toBe('p1');
    expect(appended[1].id).not.toBe('p2');
    expect(appended[0].id).not.toBe(appended[1].id);

    const activeTemplate = singleTemplateFromParsedInput(parsed);
    expect((activeTemplate?.objects[0] as any).fill).toBe('#222');
  });
});

describe('P0 统一历史时间线工具基线', () => {
  it('pushUnifiedHistory 按时间顺序追加、超限丢最旧、新操作清空 redo', () => {
    const entry = createDocumentHistoryEntry('add-page', {
      pages: [],
      activePageId: 'p1',
      width: 1080,
      height: 1080,
    });

    let undos: UnifiedHistoryItem[] = [];
    let redos: UnifiedHistoryItem[] = [{ kind: 'canvas', pageId: 'p1' }];

    ({ undos, redos } = pushUnifiedHistory(undos, redos, { kind: 'document', entry }, 2));
    expect(undos).toHaveLength(1);
    expect(redos).toHaveLength(0);

    ({ undos, redos } = pushUnifiedHistory(undos, redos, { kind: 'canvas', pageId: 'p1' }, 2));
    ({ undos, redos } = pushUnifiedHistory(undos, redos, { kind: 'canvas', pageId: 'p2' }, 2));
    expect(undos).toHaveLength(2);
    expect(undos[0]).toEqual({ kind: 'canvas', pageId: 'p1' });
    expect(undos[1]).toEqual({ kind: 'canvas', pageId: 'p2' });

    const stripped = stripCanvasHistoryMarkersForPage(undos, 'p1');
    expect(stripped).toEqual([{ kind: 'canvas', pageId: 'p2' }]);
  });
});
