import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { createStore } from '../../model/store';
import type { DesignDocument, ITemplate, LegacyYdesignDocument } from '@ydesign/core/legacy';

const originalDocument = (globalThis as any).document;

beforeAll(() => {
  if (typeof (globalThis as any).document === 'undefined') {
    (globalThis as any).document = {
      getElementById: () => null,
      createElement: () => ({ id: '', textContent: '', getContext: () => ({ font: '', measureText: () => ({ width: 10 }) }) }),
      head: { appendChild: () => {} },
      fonts: { load: async () => [] },
    };
  }
});

afterAll(() => {
  if (originalDocument === undefined) {
    delete (globalThis as any).document;
  } else {
    (globalThis as any).document = originalDocument;
  }
});

function makeWorkarea(width = 1080, height = 1080, fill = '#ffffff') {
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

/**
 * 轻量模拟 Editor：记录当前活动画布的模板数据与历史栈，
 * 用于在无浏览器 Canvas 环境中固定 MST store 的序列化、多页加载与切页行为。
 */
function createMockEditor(initialTemplate?: ITemplate) {
  let currentTemplate: ITemplate = initialTemplate
    ? JSON.parse(JSON.stringify(initialTemplate))
    : {
        version: '6.9.1',
        objects: [makeWorkarea(1080, 1080, '#ffffff')] as any,
        clipPath: undefined as any,
      };

  const listeners = new Map<string, Set<(...args: any[]) => void>>();
  let undos: any[] = [];
  let redos: any[] = [];

  const getWorkarea = () =>
    (currentTemplate.objects as any[]).find(obj => obj.id === 'workarea') ?? {
      width: 1080,
      height: 1080,
      fill: '#ffffff',
    };

  const editor: any = {
    on(event: string, fn: (...args: any[]) => void) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event)!.add(fn);
    },
    off(event: string, fn: (...args: any[]) => void) {
      listeners.get(event)?.delete(fn);
    },
    emit(event: string, payload?: any) {
      listeners.get(event)?.forEach(fn => fn(payload));
    },
    /** 测试辅助：模拟用户在当前页画布上新增元素（尚未切页） */
    __mutateActiveCanvas(mutator: (tpl: ITemplate) => void) {
      mutator(currentTemplate);
    },
    __getCurrentTemplate() {
      return currentTemplate;
    },
    customCanvas: {
      canvas: {
        getObjects: () => currentTemplate.objects,
      },
    },
    workareaHandler: {
      getWorkarea,
      setWorkareaBgColor: vi.fn((color: any) => {
        const wa = getWorkarea();
        wa.fill = color;
      }),
      setSize: vi.fn(({ width, height }: { width: number; height: number }) => {
        const wa = getWorkarea();
        wa.width = width;
        wa.height = height;
      }),
    },
    imageCropHandler: {
      isCroping: () => false,
      cropCancel: vi.fn(),
    },
    hotkeyHandler: {
      register: vi.fn(),
    },
    objectsHandler: {
      findOneById: (id: string) => (currentTemplate.objects as any[]).find(o => o.id === id),
      update: vi.fn(),
      remove: vi.fn(),
      clone: vi.fn(),
      addJson: vi.fn(),
    },
    historyHandler: {
      init: vi.fn(() => {
        undos = [];
        redos = [];
      }),
      getStatus: () => ({ hasUndo: undos.length > 0, hasRedo: redos.length > 0, undos, redos }),
      exportStacks: () => ({ undos: [...undos], redos: [...redos], current: [], currentBgColor: '' }),
      importStacks: vi.fn((snap: any) => {
        undos = [...(snap.undos ?? [])];
        redos = [...(snap.redos ?? [])];
      }),
      undo: vi.fn(),
      redo: vi.fn(),
    },
    rendererHandler: {
      toJSON: () => JSON.parse(JSON.stringify(currentTemplate)),
      toObject: () => JSON.parse(JSON.stringify(currentTemplate)),
    },
    sceneHandler: {
      exportToJSON: () => JSON.parse(JSON.stringify(currentTemplate)),
      importFromJSON: vi.fn(async (tpl: ITemplate) => {
        currentTemplate = JSON.parse(JSON.stringify(tpl));
        return getWorkarea();
      }),
      switchScene: vi.fn(async (tpl: ITemplate) => {
        currentTemplate = JSON.parse(JSON.stringify(tpl));
        return getWorkarea();
      }),
      toThumbnail: vi.fn(async () => `data:image/png;base64,thumb-${getWorkarea().fill}`),
      createBlankScene: ({ width, height, background }: { width: number; height: number; background: string }) => ({
        version: '6.9.1',
        objects: [makeWorkarea(width, height, background)],
        clipPath: undefined,
      }),
    },
  };

  return editor;
}

describe('P0 Store 兼容基线：三种输出、loadJSON 模式与旧调用方', () => {
  it('P0.1：无 editor 或无 pages 时 toDocumentJSON / toDraftJSON 返回 null', () => {
    const store = createStore({ key: 'test-null' });
    expect(store.toDocumentJSON()).toBeNull();
    expect(store.toDraftJSON()).toBeNull();
  });

  it('P0.1：含双页、不同背景、页名、缩略图和指定活动页时，三种输出满足各自契约且包含未切页编辑', async () => {
    const store = createStore({ key: 'test-three-outputs' });
    const editor = createMockEditor();
    store._setEditor(editor);

    const inputDoc: DesignDocument = {
      width: 1080,
      height: 1920,
      fonts: [],
      activePageId: 'page-2',
      unit: 'px',
      dpi: 72,
      custom: { templateId: 'tpl-01' },
      pages: [
        {
          id: 'page-1',
          name: '封面页',
          width: 1080,
          height: 1920,
          background: '#ffffff',
          thumbnail: 'data:image/png;base64,cover',
          objects: [makeWorkarea(1080, 1920, '#ffffff')],
        },
        {
          id: 'page-2',
          name: '详情页',
          width: 1080,
          height: 1920,
          background: '#112233',
          thumb: 'data:image/png;base64,detail-legacy',
          objects: [
            makeWorkarea(1080, 1920, '#112233'),
            { id: 'txt-1', type: 'textbox', text: '初始文案', fontFamily: 'Arial', left: 50, top: 60 },
          ],
        },
      ],
    };

    await store.loadJSON(inputDoc);
    expect(store.activePageId).toBe('page-2');

    // 未切页，直接在当前页画布上新增一个元素
    editor.__mutateActiveCanvas((tpl: ITemplate) => {
      (tpl.objects as any[]).push({ id: 'rect-new', type: 'rect', left: 100, top: 200, width: 80, height: 80 });
    });

    // 1. toJSON()：仅当前页 Fabric JSON，不含 pages[]（脚手架模板单页契约）
    const singleJSON = store.toJSON();
    expect(singleJSON).toBeDefined();
    expect('pages' in singleJSON).toBe(false);
    expect(singleJSON.objects.some((o: any) => o.id === 'rect-new')).toBe(true);

    // 2. toDocumentJSON()：多页工程，省略 name / thumbnail，保留其余文档字段与最新编辑
    const docJSON = store.toDocumentJSON()!;
    expect(docJSON).not.toBeNull();
    expect(docJSON.activePageId).toBe('page-2');
    expect(docJSON.unit).toBe('px');
    expect(docJSON.dpi).toBe(72);
    // 现有行为基线：_loadJSONReplace 尚未把 doc.custom 回填到 store.custom
    expect(docJSON.custom).toBeNull();
    expect(docJSON.pages).toHaveLength(2);
    expect('name' in docJSON.pages[0]).toBe(false);
    expect('thumbnail' in docJSON.pages[0]).toBe(false);
    expect(docJSON.pages[1].objects.some((o: any) => o.id === 'rect-new')).toBe(true);

    // 3. toDraftJSON()：保留 pages[].name 与 thumbnail（非活动页保留原缩略图，活动页加载后由 toThumbnail 刷新）
    const draftJSON = store.toDraftJSON()!;
    expect(draftJSON).not.toBeNull();
    expect(draftJSON.pages[0].name).toBe('封面页');
    expect(draftJSON.pages[0].thumbnail).toBe('data:image/png;base64,cover');
    expect(draftJSON.pages[1].name).toBe('详情页');
    expect(draftJSON.pages[1].thumbnail).toBe('data:image/png;base64,thumb-#112233');
    expect(draftJSON.pages[1].objects.some((o: any) => o.id === 'rect-new')).toBe(true);

    // 重载草稿后活动页与缩略图不串页
    const store2 = createStore({ key: 'test-reload' });
    const editor2 = createMockEditor();
    store2._setEditor(editor2);
    await store2.loadJSON(draftJSON);
    expect(store2.activePageId).toBe('page-2');
    expect(store2.pages[0].thumbnail).toBe('data:image/png;base64,cover');
    expect(store2.pages[1].thumbnail).toBe('data:image/png;base64,thumb-#112233');
    expect(store2.toJSON().objects.some((o: any) => o.id === 'rect-new')).toBe(true);
  });

  it('P0.2：loadJSON 支持 replace / append / replace-page 以及旧 ydesign-document 信封', async () => {
    const store = createStore({ key: 'test-modes' });
    const editor = createMockEditor();
    store._setEditor(editor);

    // 1. 旧信封 replace
    const legacy: LegacyYdesignDocument = {
      version: '1.0',
      kind: 'ydesign-document',
      activeSceneId: 's1',
      scenes: [
        {
          id: 's1',
          name: 'Legacy 1',
          width: 800,
          height: 600,
          data: { version: '6.9.1', objects: [makeWorkarea(800, 600, '#eeeeee')] as any, clipPath: undefined as any },
        },
      ],
    };
    await store.loadJSON(legacy);
    expect(store.pages).toHaveLength(1);
    expect(store.activePageId).toBe('s1');

    // 2. append（importPage）追加单页且 ID 不冲突
    await store.importPage({
      version: '6.9.1',
      objects: [makeWorkarea(800, 600, '#ffeedd'), { id: 'el-a', type: 'rect' }],
    } as any);
    expect(store.pages).toHaveLength(2);
    expect(store.pages[0].id).not.toBe(store.pages[1].id);
    const secondPageId = store.pages[1].id;
    expect(store.activePageId).toBe(secondPageId);

    // 3. replace-page 仅替换目标页，不损坏另一页
    await store.replacePage(
      {
        version: '6.9.1',
        objects: [makeWorkarea(800, 600, '#abcdef'), { id: 'el-replaced', type: 'textbox', text: '新内容' }],
      } as any,
      { pageId: secondPageId }
    );
    expect(store.pages).toHaveLength(2);
    expect(store.pages[0].id).toBe('s1');
    expect((store.pages[0].data?.objects[0] as any).fill).toBe('#eeeeee');
    expect(store.toJSON().objects.some((o: any) => o.id === 'el-replaced')).toBe(true);
  });

  it('P0.2 & P0.4：PSD 转换产物加载进 store 后再导出往返一致', async () => {
    const store = createStore({ key: 'test-psd-roundtrip' });
    const editor = createMockEditor();
    store._setEditor(editor);

    const psdDoc: DesignDocument = {
      width: 200,
      height: 100,
      unit: 'px',
      dpi: 72,
      fonts: [],
      custom: { source: 'psd-import' },
      activePageId: 'psd-page-1',
      pages: [
        {
          id: 'psd-page-1',
          name: 'From PSD',
          width: 200,
          height: 100,
          background: '#ffffff',
          objects: [
            makeWorkarea(200, 100, '#ffffff'),
            {
              id: 'title-1',
              name: 'Title',
              type: 'textbox',
              text: 'Hello Ydesign',
              fontFamily: 'ArialMT',
              fontSize: 24,
            },
          ],
        },
      ],
    };

    await store.loadJSON(psdDoc);
    const exported = store.toDocumentJSON()!;
    expect(exported.width).toBe(200);
    expect(exported.height).toBe(100);
    expect(exported.unit).toBe('px');
    expect(exported.dpi).toBe(72);
    // 现有行为基线：_loadJSONReplace 尚未回填 doc.custom（P1 新内核需明确保留 custom）
    expect(exported.custom).toBeNull();
    expect(exported.pages).toHaveLength(1);
    const textObj = exported.pages[0].objects.find((o: any) => o.type === 'textbox');
    expect(textObj).toMatchObject({
      name: 'Title',
      text: 'Hello Ydesign',
      fontFamily: 'ArialMT',
      fontSize: 24,
    });
  });

  it('P0.3 & P0.4：store.on("change") 兼容触发；切页完成后 _switchingPage 复位为 false', async () => {
    const store = createStore({ key: 'test-events' });
    const editor = createMockEditor();
    store._setEditor(editor);

    const onChange = vi.fn();
    store.on('change', onChange);

    await store.loadJSON({
      width: 800,
      height: 600,
      fonts: [],
      activePageId: 'p1',
      pages: [
        { id: 'p1', name: 'P1', width: 800, height: 600, background: '#111', objects: [makeWorkarea(800, 600, '#111')] },
        { id: 'p2', name: 'P2', width: 800, height: 600, background: '#222', objects: [makeWorkarea(800, 600, '#222')] },
      ],
    });

    await store.setActivePage('p2');
    expect(store._switchingPage).toBe(false);
    expect(store.activePageId).toBe('p2');

    // 模拟画布对象镜像更新触发 change
    store.setObjects([makeWorkarea(800, 600, '#222'), { id: 'obj-1', type: 'rect' }]);
    expect(onChange).toHaveBeenCalled();
  });
});
