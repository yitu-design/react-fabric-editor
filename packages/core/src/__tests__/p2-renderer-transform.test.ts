import { describe, it, expect, vi } from 'vitest';
import {
  GEOMETRY_EPSILON,
  createEditor,
  selectSelectionAngle,
  type ChangeSet,
  type Renderer,
  type RendererInput,
} from '../headless';
import { getElementCenter } from '../plugins/transform';
import { FabricRenderer } from '../renderer/fabric/fabric-renderer';
import { defineFabricPlugin } from '../renderer/fabric/fabric-plugin';

function createMockRenderer(name = 'mock-renderer') {
  let listener: ((input: RendererInput) => void) | null = null;
  const changes: ChangeSet[] = [];
  const selections: Array<readonly string[]> = [];

  const renderer: Renderer = {
    name,
    mount: vi.fn(),
    render: vi.fn(),
    applyChanges: vi.fn(cs => changes.push(cs)),
    setSelection: vi.fn(ids => selections.push(ids)),
    setViewport: vi.fn(),
    resize: vi.fn(),
    onInput: vi.fn(fn => {
      listener = fn;
      return () => {
        if (listener === fn) listener = null;
      };
    }),
    destroy: vi.fn(),
  };

  return {
    renderer,
    changes,
    selections,
    emitInput(input: RendererInput) {
      listener?.(input);
    },
  };
}

describe('P2：矩形变换命令、预览/提交/取消、选择器订阅与自定义 Renderer', () => {
  it('验收 1：单选矩形输入 -90° 规范化为 270° 且中心不动；锁定后重试文档和历史均不变', () => {
    const mock = createMockRenderer();
    const editor = createEditor({ renderer: mock.renderer });
    editor.mount({} as HTMLElement);

    editor.commands.addRect({ id: 'r1', x: 100, y: 200, width: 80, height: 40, rotation: 0 });
    editor.select(['r1']);

    const centerBefore = getElementCenter(editor.getState().document.pages[0].children[0]);
    const angles: Array<number | null> = [];
    editor.subscribe(selectSelectionAngle, v => angles.push(v));

    editor.commands.rotateSelection(-90);

    const rectAfter = editor.getState().document.pages[0].children[0];
    const centerAfter = getElementCenter(rectAfter);
    expect(rectAfter.rotation).toBe(270);
    expect(selectSelectionAngle(editor.getState())).toBe(270);
    expect(angles).toEqual([270]);
    expect(Math.abs(centerAfter.x - centerBefore.x)).toBeLessThan(GEOMETRY_EPSILON);
    expect(Math.abs(centerAfter.y - centerBefore.y)).toBeLessThan(GEOMETRY_EPSILON);

    // 锁定后重试：文档、revision、历史均不变化
    editor.commands.updateElement('r1', { locked: true });
    const revBeforeLockRotate = editor.getState().revision;
    const onDocChanged = vi.fn();
    editor.on('document:changed', onDocChanged);

    editor.commands.rotateSelection(45);
    expect(editor.getState().revision).toBe(revBeforeLockRotate);
    expect(onDocChanged).not.toHaveBeenCalled();
    expect(editor.getState().document.pages[0].children[0].rotation).toBe(270);
  });

  it('验收 2：多选两个初始角度不同的矩形绕共同中心旋转，保持相对角度且整体角度读数正确', () => {
    const editor = createEditor();
    editor.commands.addRect({ id: 'r1', x: 0, y: 0, width: 100, height: 100, rotation: 15 });
    editor.commands.addRect({ id: 'r2', x: 200, y: 0, width: 100, height: 100, rotation: 45 });
    editor.select(['r1', 'r2']);

    expect(selectSelectionAngle(editor.getState())).toBe(0);

    // 绕共同中心 (150, 50) 顺时针旋转 90°
    editor.commands.rotateSelection(90);

    const [r1, r2] = editor.getState().document.pages[0].children;
    // 相对角度保持 30°
    expect(r1.rotation).toBe(105);
    expect(r2.rotation).toBe(135);
    expect(r2.rotation - r1.rotation).toBe(30);
    expect(selectSelectionAngle(editor.getState())).toBe(90);

    // 原中心 (50, 50) 绕 (150, 50) 顺时针 90° -> (150, -50)
    const c1 = getElementCenter(r1);
    const c2 = getElementCenter(r2);
    expect(Math.abs(c1.x - 150)).toBeLessThan(GEOMETRY_EPSILON);
    expect(Math.abs(c1.y - -50)).toBeLessThan(GEOMETRY_EPSILON);
    expect(Math.abs(c2.x - 150)).toBeLessThan(GEOMETRY_EPSILON);
    expect(Math.abs(c2.y - 150)).toBeLessThan(GEOMETRY_EPSILON);
  });

  it('验收 3：连续拖动按帧预览不改变图层列表引用，松手仅 1 次提交/历史/通知，undo/redo 恢复起终点', () => {
    const mock = createMockRenderer();
    const editor = createEditor({ renderer: mock.renderer });
    editor.mount({} as HTMLElement);

    editor.commands.addRect({ id: 'r1', x: 10, y: 20, width: 100, height: 60 });
    const layersRefBefore = editor.getState().document.pages[0].children;
    const onDocChanged = vi.fn();
    editor.on('document:changed', onDocChanged);

    mock.emitInput({ type: 'transform:start', ids: ['r1'] });
    mock.emitInput({ type: 'transform:preview', updates: [{ id: 'r1', x: 25, y: 30 }] });
    mock.emitInput({ type: 'transform:preview', updates: [{ id: 'r1', x: 50, y: 40 }] });
    mock.emitInput({ type: 'transform:preview', updates: [{ id: 'r1', x: 75, y: 60 }] });

    // 拖动期间图层列表引用完全稳定，不触发文档变更
    expect(editor.getState().document.pages[0].children).toBe(layersRefBefore);
    expect(editor.getState().preview.active).toBe(true);
    expect(onDocChanged).not.toHaveBeenCalled();

    // 松手提交
    mock.emitInput({ type: 'transform:commit', updates: [{ id: 'r1', x: 75, y: 60 }] });
    expect(editor.getState().preview.active).toBe(false);
    expect(onDocChanged).toHaveBeenCalledTimes(1);
    expect(editor.getState().document.pages[0].children[0]).toMatchObject({ x: 75, y: 60 });

    // 撤销恢复起点，重做恢复终点
    editor.commands.undo();
    expect(editor.getState().document.pages[0].children[0]).toMatchObject({ x: 10, y: 20 });
    editor.commands.redo();
    expect(editor.getState().document.pages[0].children[0]).toMatchObject({ x: 75, y: 60 });
  });

  it('验收 4：拖动后取消或在预览时卸载，不留下历史、迟到写入或其他实例选区变化', () => {
    const mock1 = createMockRenderer('r1');
    const mock2 = createMockRenderer('r2');
    const e1 = createEditor({ renderer: mock1.renderer });
    const e2 = createEditor({ renderer: mock2.renderer });

    const unmount1 = e1.mount({} as HTMLElement);
    e2.mount({} as HTMLElement);

    e1.commands.addRect({ id: 'a', x: 10, y: 10 });
    e2.commands.addRect({ id: 'b', x: 20, y: 20 });
    e2.select(['b']);

    const revBefore = e1.getState().revision;

    // 1) 拖动后取消
    mock1.emitInput({ type: 'transform:start', ids: ['a'] });
    mock1.emitInput({ type: 'transform:preview', updates: [{ id: 'a', x: 99 }] });
    mock1.emitInput({ type: 'transform:cancel' });
    expect(e1.getState().preview.active).toBe(false);
    expect(e1.getState().revision).toBe(revBefore);
    expect(e1.getState().document.pages[0].children[0].x).toBe(10);

    // 2) 预览时卸载，随后模拟迟到 commit 输入
    mock1.emitInput({ type: 'transform:start', ids: ['a'] });
    mock1.emitInput({ type: 'transform:preview', updates: [{ id: 'a', x: 120 }] });
    unmount1();

    mock1.emitInput({ type: 'transform:commit', updates: [{ id: 'a', x: 120 }] });
    expect(e1.getState().preview.active).toBe(false);
    expect(e1.getState().revision).toBe(revBefore);
    expect(e1.getState().document.pages[0].children[0].x).toBe(10);
    // 另一实例选区完全不受影响
    expect(e2.getState().session.selectionIds).toEqual(['b']);
  });

  it('内置 FabricRenderer 满足 Renderer 协议且支持安全构造与销毁', async () => {
    const renderer = new FabricRenderer({ width: 400, height: 300 });
    expect(renderer.name).toBe('fabric');
    expect(renderer.capabilities?.exportImage).toBe(true);
    expect(renderer.getCanvas()).toBeNull();
    const off = renderer.onInput(() => {});
    off();
    await expect(renderer.destroy()).resolves.toBeUndefined();
  });

  it('defineFabricPlugin 可将 Fabric 增强能力包装为可插拔、可卸载的 renderer: fabric 插件', async () => {
    const teardown = vi.fn();
    const fabricPlugin = defineFabricPlugin({
      name: 'custom-fabric-handler',
      setup(ctx) {
        ctx.registerCommand('pingFabric', () => 'pong');
        return teardown;
      },
      setupCanvas() {},
    });

    // 非 Fabric 渲染器下自动拒绝安装
    expect(() => createEditor({ renderer: createMockRenderer('svg').renderer, plugins: [fabricPlugin] })).toThrow(
      /requires renderer "fabric"/
    );

    // FabricRenderer 下正常安装、调用命令并在 destroy 时自动清理
    const editor = createEditor({ renderer: new FabricRenderer(), plugins: [fabricPlugin] });
    expect(editor.getInstalledPlugins()).toContain('custom-fabric-handler');
    expect(editor.commands.pingFabric()).toBe('pong');
    await editor.destroy();
    expect(teardown).toHaveBeenCalledTimes(1);
  });
});
