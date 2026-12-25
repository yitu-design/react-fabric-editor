import { expect, it, onTestFinished, vi } from 'vitest';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { runInAction } from 'mobx';
import {
  SCHEMA_VERSION,
  createRectElement,
  createTextElement,
  type DesignDocument,
} from '@ydesign/core';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { createStore } from '@ydesign/react-editor/model/store';
import { psdToJson } from '@ydesign/psd-import';
import { buildMinimalPsd } from '../../../packages/psd-import/tests/minimal-psd';
import { createProject } from '../src/project';
import { createPoster } from '../src/poster';

function mountEditor() {
  const store = createStore({ key: 'compat' });
  const host = document.createElement('div');
  host.style.cssText = 'display:flex;width:640px;height:480px';
  document.body.append(host);
  const root = createRoot(host);
  onTestFinished(async () => {
    root.unmount();
    host.remove();
    await store.editor.destroy();
  });
  flushSync(() => root.render(<Workspace store={store} />));
  expect(store.editor).toBeTruthy();
  return store;
}

function twoPages(): DesignDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    unit: 'mm',
    dpi: 144,
    fonts: [{ fontFamily: 'Arial' }],
    custom: { source: 'compat-test', businessId: 'demo' },
    pages: [
      {
        id: 'a',
        name: '封面',
        width: 100,
        height: 120,
        background: '#eefaff',
        children: [createTextElement({ id: 'title', text: 'Title', fontFamily: 'Arial', x: 8, y: 10 })],
      },
      {
        id: 'b',
        name: '正文',
        width: 240,
        height: 160,
        background: '#ffeecc',
        children: [createRectElement({ id: 'box', width: 40, height: 20, x: 10, y: 12, fill: '#000000' })],
      },
    ],
  };
}

const png = /^data:image\/png;base64,iVBOR/;

it('createStore 自带初始页并导出 v2 文档，loadJSON 完整保留多页与元数据', async () => {
  const store = mountEditor();
  expect(store.pages).toHaveLength(1);
  expect(store.toJSON().schemaVersion).toMatch(/^2\./);

  await store.loadJSON(twoPages());
  expect(store.pages.map(page => page.id)).toEqual(['a', 'b']);
  expect(store.unit).toBe('mm');
  expect(store.dpi).toBe(144);

  store.editor.setActivePage('b');
  store.editor.commands.updateElement('box', { x: 73 });

  const saved = JSON.parse(JSON.stringify(store.toJSON())) as DesignDocument;
  expect(saved).toMatchObject({
    unit: 'mm',
    dpi: 144,
    custom: { source: 'compat-test', businessId: 'demo' },
    fonts: [{ fontFamily: 'Arial' }],
    pages: [
      { id: 'a', name: '封面', width: 100, height: 120, background: '#eefaff' },
      { id: 'b', name: '正文', width: 240, height: 160, background: '#ffeecc', children: [{ id: 'box', x: 73 }] },
    ],
  });

  await store.loadJSON(saved);
  expect(store.pages[1].children[0]).toMatchObject({ id: 'box', x: 73 });
});

it('store 门面方法支持加页、改尺寸、单位、背景色与导出 PNG', async () => {
  const store = mountEditor();
  const pageId = store.addPage({ width: 320, height: 240, background: '#112233' });
  expect(store.pages.map(p => p.id)).toContain(pageId);
  expect(store.activePage.id).toBe(pageId);
  expect([store.width, store.height]).toEqual([320, 240]);

  store.setSize({ width: 400, height: 300 });
  store.setUnit({ unit: 'cm', dpi: 300 });
  store.setBackgroundColor('#445566');
  expect([store.width, store.height, store.unit, store.dpi]).toEqual([400, 300, 'cm', 300]);
  expect(store.activePage.background).toBe('#445566');

  const dataUrl = await store.toDataURL({ mimeType: 'image/png', pixelRatio: 1, pageId });
  expect(dataUrl).toMatch(png);
});

it('store.on("change") 仅在命令或历史变更时通知并可解绑', async () => {
  const store = mountEditor();
  const changed = vi.fn();
  const off = store.on('change', changed);

  await store.loadJSON(twoPages());
  store.editor.setActivePage('b');
  store.editor.select(['box']);
  expect(changed).toHaveBeenCalledTimes(0);

  store.editor.commands.updateElement('box', { x: 52 });
  expect(changed).toHaveBeenCalledTimes(1);

  store.editor.commands.undo();
  expect(changed).toHaveBeenCalledTimes(2);

  off();
  store.editor.commands.updateElement('box', { x: 64 });
  expect(changed).toHaveBeenCalledTimes(2);
});

it('真实 PSD 转换结果是 v2 文档并可直接载入 store', async () => {
  const store = mountEditor();
  const psd = await psdToJson({ psd: buildMinimalPsd(), pageName: 'From PSD' });
  expect(psd.schemaVersion).toMatch(/^2\./);
  expect(psd.pages).toHaveLength(1);
  expect(psd.pages[0].name).toBe('From PSD');
  expect(psd.pages[0].children).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        type: 'text',
        text: 'Hello Ydesign',
        fontFamily: 'ArialMT',
        fontSize: 24,
      }),
    ])
  );

  await store.loadJSON(psd);
  expect(store.activePage.name).toBe('From PSD');
  expect(store.activePage.width).toBe(200);
  expect(store.activePage.height).toBe(100);
});

it('Project 自动保存本地草稿并在刷新后恢复', async () => {
  const store = mountEditor();
  const project = createProject({ store });
  const key = 'ydesign-demo-draft';
  localStorage.removeItem(key);
  onTestFinished(() => {
    project.dispose();
    localStorage.removeItem(key);
    vi.useRealTimers();
  });

  await project.firstLoad(twoPages());
  expect(localStorage.getItem(key)).toBeNull();

  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  store.editor.setActivePage('b');
  store.editor.commands.updateElement('box', { x: 88 });
  await vi.advanceTimersByTimeAsync(800);

  const draft = JSON.parse(localStorage.getItem(key)!) as DesignDocument;
  expect(draft.pages[1].children[0]).toMatchObject({ id: 'box', x: 88 });

  runInAction(() => {
    project.status = 'loading';
  });
  await store.loadJSON(twoPages());
  await project.loadById();
  expect(store.pages[1].children[0]).toMatchObject({ id: 'box', x: 88 });
});

it('createPoster 根据 URL 参数生成初始 v2 文档', () => {
  const params = new URLSearchParams({
    width: '100',
    height: '50',
    unit: 'mm',
    dpi: '144',
    createInfo: JSON.stringify({ bg: { backgroundColor: '#123456' } }),
  });
  const doc = createPoster(params);
  expect(doc.schemaVersion).toMatch(/^2\./);
  expect(doc.unit).toBe('mm');
  expect(doc.dpi).toBe(144);
  expect(doc.pages[0].background).toBe('#123456');
  expect(doc.pages[0].children).toHaveLength(1);
  expect(doc.pages[0].children[0].type).toBe('text');
});
