import { describe, it, expect, vi } from 'vitest';
import { createEditor, type Renderer } from '../headless';
import { FabricRenderer } from '../renderer/fabric/fabric-renderer';
import {
  createGuidelinesPlugin,
  createInpaintPlugin,
  createRulerPlugin,
} from '../plugins/fabric/handlers';

describe('Fabric Handler 插件', () => {
  it('按需注册单个或多个 Fabric Handler 插件，未注册的不存在，destroy 正常卸载', async () => {
    const editor = createEditor({
      renderer: new FabricRenderer(),
      plugins: [createRulerPlugin(), createGuidelinesPlugin()],
    });

    expect(editor.getInstalledPlugins()).toContain('fabric-ruler');
    expect(editor.getInstalledPlugins()).toContain('fabric-guidelines');
    expect(editor.getInstalledPlugins()).not.toContain('fabric-inpaint');

    expect('startInpaint' in editor.commands).toBe(false);
    expect(() => editor.commands.startInpaint()).toThrow(/not registered/);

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
