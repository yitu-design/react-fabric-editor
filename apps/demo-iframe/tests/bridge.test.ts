import { afterEach, expect, it, vi } from 'vitest';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { attachIframeBridge } from '../src/bridge';

vi.mock('@ydesign/react-editor/config', () => ({ setTranslations: vi.fn() }));
vi.mock('@ydesign/react-editor/side-panel/upload-panel', () => ({
  setUploadAssets: vi.fn(),
  setUploadFunc: vi.fn(),
}));

function setup(jsonUrl?: string) {
  vi.useFakeTimers();
  const parent = { postMessage: vi.fn() };
  const events = new EventTarget();
  vi.stubGlobal('window', Object.assign(events, { parent, setTimeout, clearTimeout }));
  const json = { schemaVersion: '2.1.0', pages: [{ id: 'first' }, { id: 'second' }] };
  const off = vi.fn();
  const store = {
    on: vi.fn((_event: string, _listener: () => void) => off),
    loadJSON: vi.fn(),
    toJSON: vi.fn(() => json),
    toDataURL: vi.fn(async () => 'data:image/png;base64,abc'),
  };
  const bridge = attachIframeBridge(store as unknown as StoreType, jsonUrl);
  expect(store.on).toHaveBeenCalledWith('change', expect.any(Function));
  const change = store.on.mock.calls[0][1];
  const load = () => events.dispatchEvent(Object.assign(new Event('message'), { source: parent, data: { type: 'jsonLoad', json } }));
  return { bridge, store, change, load, json, off, post: parent.postMessage };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('防抖保存整份文档，卸载后取消订阅和未发送的保存', async () => {
  const { bridge, change, post, json, off } = setup();
  await bridge.ready;
  change();
  vi.advanceTimersByTime(300);
  change();
  vi.advanceTimersByTime(399);
  expect(post).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(post).toHaveBeenCalledWith({ type: 'change', json }, '*');
  change();
  bridge.dispose();
  vi.runAllTimers();
  expect(off).toHaveBeenCalledOnce();
  expect(post).toHaveBeenCalledOnce();
});

it('宿主载入不会回传新文档，发布返回当前页 PNG 与完整 JSON', async () => {
  const { bridge, store, change, load, json, post } = setup();
  await bridge.ready;
  change();
  load();
  await vi.runAllTimersAsync();
  expect(store.loadJSON).toHaveBeenCalledWith(json);
  expect(post).not.toHaveBeenCalled();
  await bridge.publish();
  expect(store.toDataURL).toHaveBeenCalledWith({ mimeType: 'image/png', pixelRatio: 1, quality: 1 });
  expect(post).toHaveBeenCalledWith({ type: 'publish', dataURL: 'data:image/png;base64,abc', json }, '*');
  bridge.dispose();
});

it('宿主提前注入时，迟到的 jsonUrl 不覆盖宿主设计稿', async () => {
  vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ pages: [] }) }));
  const { bridge, store, change, load, json, post } = setup('/design.json');
  change();
  load();
  await bridge.ready;
  vi.runAllTimers();
  expect(store.loadJSON).toHaveBeenCalledExactlyOnceWith(json);
  expect(post).not.toHaveBeenCalled();
  bridge.dispose();
});
