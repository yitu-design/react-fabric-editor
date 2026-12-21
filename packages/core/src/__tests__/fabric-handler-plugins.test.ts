import { describe, it, expect, vi } from 'vitest';
import { createEditor, type Renderer } from '../headless';
import { FabricRenderer } from '../renderer/fabric/fabric-renderer';
import {
  createFabricHandlerPlugins,
  createGuidelinesPlugin,
  createInpaintPlugin,
  createRulerPlugin,
} from '../plugins/fabric/handlers';

describe('Fabric Handler 插件化：19 个 Handler 作为可插拔 renderer: fabric 插件', () => {
  it('createFabricHandlerPlugins 默认提供全部 19 个 Fabric 插件，支持按项禁用', () => {
    const all = createFabricHandlerPlugins();
    expect(all).toHaveLength(19);
    expect(all.every(p => p.renderer === 'fabric')).toBe(true);

    const partial = createFabricHandlerPlugins({ ruler: false, inpaint: false });
    expect(partial).toHaveLength(17);
    expect(partial.some(p => p.name === 'fabric-ruler')).toBe(false);
    expect(partial.some(p => p.name === 'fabric-inpaint')).toBe(false);
  });

  it('按需注册单个或多个 Fabric Handler 插件，未注册的不存在，destroy 正常卸载', async () => {
    const editor = createEditor({
      renderer: new FabricRenderer(),
      plugins: [createRulerPlugin(), createGuidelinesPlugin()],
    });

    expect(editor.getInstalledPlugins()).toContain('fabric-ruler');
    expect(editor.getInstalledPlugins()).toContain('fabric-guidelines');
    expect(editor.getInstalledPlugins()).not.toContain('fabric-inpaint');

    // 未 mount 时获取 Handler 返回 null，不报错
    expect(editor.commands['get:fabric-ruler']()).toBeNull();
    expect(() => editor.commands['get:fabric-inpaint']()).toThrow(/not registered/);

    await editor.destroy();
  });

  it('在非 Fabric 渲染器下安装 Fabric Handler 插件会被拒绝', () => {
    const nonFabricRenderer: Renderer = {
      name: 'svg',
      mount: vi.fn(),
      render: vi.fn(),
      applyChanges: vi.fn(),
      setSelection: vi.fn(),
      setViewport: vi.fn(),
      resize: vi.fn(),
      onInput: vi.fn(() => () => {}),
      destroy: vi.fn(),
    };

    expect(() =>
      createEditor({
        renderer: nonFabricRenderer,
        plugins: [createInpaintPlugin()],
      })
    ).toThrow(/requires renderer "fabric"/);
  });
});
