import { expect, it, onTestFinished, vi } from 'vitest';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { runInAction } from 'mobx';
import { Group, Rect, type DesignDocument } from '@ydesign/core/legacy';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { createStore } from '@ydesign/react-editor/model/store';
import { psdToJson } from '../../../packages/psd-import/src';
import { buildMinimalPsd } from '../../../packages/psd-import/tests/minimal-psd';
import { attachIframeBridge } from '../../demo-iframe/src/bridge';
import { createProject } from '../src/project';

// 走消费方的公开入口。每条用例独立挂载真实 Workspace，不共享 Fabric 或 MST 状态。
function mountEditor() {
  const store = createStore({ key: 'compat' });
  const host = document.createElement('div');
  host.style.cssText = 'display:flex;width:640px;height:480px';
  document.body.append(host);
  const root = createRoot(host);
  onTestFinished(() => {
    root.unmount();
    host.remove();
  });
  flushSync(() => root.render(<Workspace store={store} />));
  expect(store.editor).toBeTruthy();
  return store;
}

function twoPages(): DesignDocument {
  return {
    width: 240,
    height: 160,
    activePageId: 'b',
    unit: 'mm',
    dpi: 144,
    fonts: [],
    pages: [
      {
        id: 'a',
        name: '封面',
        width: 100,
        height: 120,
        background: '#eefaff',
        objects: [],
        clipPath: { type: 'rect', width: 100, height: 120 },
        thumb: 'cover.png',
      },
      {
        id: 'b',
        name: '正文',
        width: 240,
        height: 160,
        background: '#ffeecc',
        objects: [{ id: 'box', type: 'rect', width: 40, height: 20, left: 10, top: 12, fill: '#000000' }],
      },
    ],
  };
}

const png = /^data:image\/png;base64,iVBOR/;

// P0 仅记录旧实现缺陷。仍然执行正向断言，修复后必须移除 fails 标记。
// VITE_STRICT_COMPAT=1 可直接查看这些用例的原始失败信息。
const knownIssue = import.meta.env.VITE_STRICT_COMPAT === '1' ? it : it.fails;

it('未挂载或尚无页面时不导出空工程和草稿', () => {
  for (const store of [createStore({ key: 'unmounted' }), mountEditor()]) {
    expect(store.toDocumentJSON()).toBeNull();
    expect(store.toDraftJSON()).toBeNull();
  }
});

it.each(['toJSON', 'toDocumentJSON', 'toDraftJSON'] as const)('%s 独立保存并重载，包含未切页的最后一次修改', async method => {
  const store = mountEditor();
  await store.loadJSON(twoPages());
  store.editor!.objectsHandler.update({ left: 73 }, 'box', true);
  const saved = JSON.parse(JSON.stringify(store[method]()));
  if (method === 'toJSON') {
    expect(saved).not.toHaveProperty('pages');
    expect(saved.objects).toMatchObject([
      { id: 'workarea', width: 240, height: 160 },
      { id: 'box', left: 73 },
    ]);
    // 两个脚手架都会在单页数据外补齐尺寸及封面。
    await store.loadJSON({ ...saved, width: 240, height: 160, thumb: 'single.png' });
    expect(store.pages).toHaveLength(1);
  } else {
    expect(saved).toMatchObject({
      activePageId: 'b',
      unit: 'mm',
      dpi: 144,
      pages: [
        { id: 'a', width: 100, height: 120, background: '#eefaff', objects: [{ id: 'workarea', selectable: false }] },
        { id: 'b', width: 240, height: 160, background: '#ffeecc', objects: [{ id: 'workarea' }, { id: 'box', left: 73 }] },
      ],
    });
    if (method === 'toDraftJSON') {
      expect(saved.pages).toMatchObject([
        { name: '封面', thumbnail: 'cover.png' },
        { name: '正文', thumbnail: expect.stringMatching(png) },
      ]);
    } else {
      for (const page of saved.pages) {
        expect(page).not.toHaveProperty('name');
        expect(page).not.toHaveProperty('thumbnail');
      }
    }
    await store.loadJSON(saved);
    expect(store.activePageId).toBe('b');
    expect(store.pages.map(page => page.id)).toEqual(['a', 'b']);
    if (method === 'toDraftJSON') {
      expect(store.pages[0]).toMatchObject({ name: '封面', thumbnail: 'cover.png' });
      expect(store.pages[1]).toMatchObject({ name: '正文', thumbnail: expect.stringMatching(png) });
    }
  }
  expect(store.toJSON()?.objects).toMatchObject([
    { id: 'workarea', fill: '#ffeecc' },
    { id: 'box', left: 73 },
  ]);
});

knownIssue('[P0 缺陷] 未提供裁剪框的非活动页也能随多页工程保存并重载', async () => {
  const store = mountEditor();
  const input = twoPages();
  delete input.pages[0].clipPath;
  await store.loadJSON(input);
  const saved = store.toDocumentJSON()!;
  await store.loadJSON(JSON.parse(JSON.stringify(saved)));
  expect(store.activePageId).toBe('b');
});

knownIssue('[P0 缺陷] 整文档加载后再次保存保留 custom 元数据', async () => {
  const store = mountEditor();
  const custom = { source: 'psd-import', businessId: 'demo' };
  await store.loadJSON({ ...twoPages(), custom });
  expect(store.toDocumentJSON()?.custom).toEqual(custom);
});

knownIssue('[P0 缺陷] 整文档加载时保留只在非活动页使用的字体', async () => {
  const store = mountEditor();
  const doc = twoPages();
  doc.fonts = [{ fontFamily: 'Arial' }];
  doc.pages[0].objects.push({ id: 'title', type: 'textbox', text: 'Title', fontFamily: 'Arial' });
  await store.loadJSON(doc);
  expect(store.toDocumentJSON()?.fonts).toMatchObject([{ fontFamily: 'Arial' }]);
});

it('识别旧 scenes 信封，使用 activeSceneId 并保留非活动页', async () => {
  const store = mountEditor();
  const scenes = twoPages().pages.map(({ id, name, width, height, objects, background }) => ({
    id,
    name,
    width,
    height,
    data: {
      version: '6.9.1',
      clipPath: { type: 'rect', width, height },
      objects: [{ type: 'rect', id: 'workarea', width, height, fill: background }, ...objects],
    },
  }));
  await store.loadJSON({ kind: 'ydesign-document', version: '1.0', scenes, activeSceneId: 'b' });
  expect(store.toDraftJSON()).toMatchObject({
    activePageId: 'b',
    pages: [
      { id: 'a', name: '封面', background: '#eefaff' },
      { id: 'b', name: '正文', objects: [{ id: 'workarea' }, { id: 'box' }] },
    ],
  });
});

it('append 生成独立页 ID，支持插入位置、禁止激活和默认激活末页', async () => {
  const store = mountEditor();
  await store.loadJSON(twoPages());
  const incoming = twoPages();
  incoming.fonts = [{ fontFamily: 'Arial' }];
  await store.loadJSON(incoming, { mode: 'append', insertAt: 1, activate: false });
  const ids = store.pages.map(page => page.id);
  expect(new Set(ids).size).toBe(4);
  expect(ids).toEqual(['a', expect.any(String), expect.any(String), 'b']);
  expect(store.activePageId).toBe('b');
  expect(store.fonts.map(font => font.fontFamily)).toContain('Arial');
  await store.importPage(store.toJSON()!);
  expect(store.pages).toHaveLength(5);
  expect(store.activePageId).toBe(store.pages[4].id);
  expect(ids).not.toContain(store.activePageId);
});

it('追加时按 fontFamily 去重，mergeFonts=false 改为采用传入的字体列表', async () => {
  const store = mountEditor();
  await store.loadJSON(twoPages());
  const incoming = twoPages();
  incoming.fonts = [{ fontFamily: 'Arial' }, { fontFamily: 'Georgia' }];
  await store.importPage(incoming, { activate: false });
  incoming.fonts = [{ fontFamily: 'Arial' }];
  await store.importPage(incoming, { activate: false });
  expect(store.fonts.map(font => font.fontFamily)).toEqual(['Arial', 'Georgia']);
  await store.importPage(incoming, { activate: false, mergeFonts: false });
  expect(store.fonts.map(font => font.fontFamily)).toEqual(['Arial']);
});

it('replace-page 只取传入工程的活动页，替换非活动页时不覆盖当前画布', async () => {
  const store = mountEditor();
  await store.loadJSON(twoPages());
  const replacement = twoPages();
  replacement.pages[1].background = '#112233';
  await store.loadJSON(replacement, { mode: 'replace-page', pageId: 'a', activate: false });
  expect(store.toDocumentJSON()).toMatchObject({
    activePageId: 'b',
    pages: [
      { id: 'a', background: '#112233' },
      { id: 'b', background: '#ffeecc' },
    ],
  });
  await store.setActivePage('a');
  expect(store.toJSON()?.objects).toMatchObject([{ id: 'workarea', fill: '#112233' }, { id: 'box' }]);
});

it('真实 PSD 转换结果是 schemaVersion 2 文档，页面使用 children 与 text', async () => {
  const psd = await psdToJson({ psd: buildMinimalPsd(), pageName: 'From PSD' });
  expect(psd.schemaVersion).toBe('2.1.0');
  expect(psd.pages).toHaveLength(1);
  expect(psd.pages[0].name).toBe('From PSD');
  expect(psd.pages[0].width).toBe(200);
  expect(psd.pages[0].height).toBe(100);
  expect(psd.pages[0].children).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        type: 'text',
        text: 'Hello Ydesign',
        fontFamily: 'ArialMT',
        fontSize: 24,
        x: 10,
        y: 20,
      }),
    ])
  );
  expect(psd.fonts).toEqual(expect.arrayContaining([expect.objectContaining({ fontFamily: 'ArialMT' })]));
  expect(psd).not.toHaveProperty('activePageId');
  expect(psd.pages[0]).not.toHaveProperty('objects');
});

it('旧原生入口可添加分组，change 只通知实际变化并可解绑', async () => {
  const store = mountEditor();
  await store.loadJSON(twoPages());
  const editor = store.editor!;
  const resized = vi.fn();
  editor.on('workarea:changed', resized);
  editor.workareaHandler.setSize({ width: 320, height: 240 });
  expect(resized).toHaveBeenCalledWith(expect.objectContaining({ action: 'workarea:resize' }));
  expect([store.width, store.height]).toEqual([320, 240]);
  editor.off('workarea:changed', resized);
  const changed = vi.fn();
  const off = store.on('change', changed)!;
  const group = new Group([new Rect({ width: 24, height: 16 })]);
  group.set('id', 'layout');
  editor.customCanvas.canvas.add(group);
  editor.historyHandler.save('add');
  editor.objectsHandler.updateContextObjects();
  expect(changed).toHaveBeenCalledTimes(1);
  expect(store.toJSON()?.objects.at(-1)).toMatchObject({ id: 'layout', objects: [{ width: 24 }] });
  off();
  editor.objectsHandler.update({ left: 52 }, 'box', true);
  expect(changed).toHaveBeenCalledTimes(1);
});

it('Demo 切页及补缩略图时不写过渡态，结束后写入新活动页', async () => {
  const store = mountEditor();
  const project = createProject({ store });
  const key = 'ydesign-demo-draft';
  localStorage.removeItem(key);
  onTestFinished(() => {
    localStorage.removeItem(key);
    vi.useRealTimers();
  });
  await store.loadJSON(twoPages());
  expect(localStorage.getItem(key)).toBeNull();
  runInAction(() => {
    project.status = 'saved';
  });
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const transitions: string[] = [];
  const checkTransition = () => {
    transitions.push(store._switchingPage ? 'switch' : 'hydrate');
    project.persistDraft();
    expect(localStorage.getItem(key)).toBeNull();
  };
  store.editor!.on('scene:willChange', checkTransition);
  await store.importPage(store.toJSON()!, { activate: false });
  await vi.advanceTimersByTimeAsync(800);
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ activePageId: 'b' });
  localStorage.removeItem(key);
  await store.setActivePage('a');
  store.editor!.off('scene:willChange', checkTransition);
  expect(transitions).toContain('hydrate');
  expect(transitions).toContain('switch');
  await vi.advanceTimersByTimeAsync(800);
  const draft = JSON.parse(localStorage.getItem(key)!);
  expect(draft.activePageId).toBe('a');
  expect(draft.pages[1].objects[1]).toMatchObject({ id: 'box' });
  runInAction(() => {
    project.status = 'loading';
  });
  await store.setActivePage('b');
  const restoring = project.loadById();
  await vi.advanceTimersByTimeAsync(2000);
  await restoring;
  expect(store.activePageId).toBe('a');
});

function setupBridge() {
  const store = mountEditor();
  const bridge = attachIframeBridge(store);
  const messages: Record<string, unknown> = {};
  function receive(event: MessageEvent) {
    if (event.source === window && ['change', 'publish'].includes(event.data?.type)) {
      messages[event.data.type] = event.data;
    }
  }
  window.parent.addEventListener('message', receive);
  onTestFinished(() => {
    window.parent.removeEventListener('message', receive);
    bridge.dispose();
  });
  return { store, bridge, messages };
}

it('iframe 尚无多页工程时，publish 回退为当前画布 JSON', async () => {
  const { bridge, messages } = setupBridge();
  await bridge.publish();
  await expect.poll(() => messages.publish).toMatchObject({ dataURL: expect.stringMatching(png), json: { objects: [{ id: 'workarea' }] } });
});

it('iframe 接收 jsonLoad，初始化历史并向宿主发出带 PNG 的 publish', async () => {
  const { store, bridge, messages } = setupBridge();
  window.postMessage({ type: 'jsonLoad', json: twoPages() }, location.origin);
  await expect.poll(() => store.activePage?.thumbnail).toMatch(png);
  expect(store.editor!.historyHandler.getStatus().hasUndo).toBe(false);
  await bridge.publish();
  await expect.poll(() => messages.publish).toMatchObject({ dataURL: expect.stringMatching(png), json: { activePageId: 'b' } });
});

knownIssue('[P0 缺陷] iframe 编辑后向宿主发送包含最新对象的 change', async () => {
  const { store, messages } = setupBridge();
  window.postMessage({ type: 'jsonLoad', json: twoPages() }, location.origin);
  await expect.poll(() => store.activePage?.thumbnail).toMatch(png);
  store.editor!.objectsHandler.update({ left: 42 }, 'box', true);
  expect(store.objects.at(-1)).toMatchObject({ id: 'box', left: 42 });
  await expect
    .poll(() => messages.change, { timeout: 2000 })
    .toMatchObject({
      json: { activePageId: 'b', pages: [{ id: 'a' }, { id: 'b', objects: [{ id: 'workarea' }, { id: 'box', left: 42 }] }] },
    });
});
