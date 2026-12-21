import { describe, it, expect, vi } from 'vitest';
import { createEditor, createFabricEffectsPlugin } from '../headless';
import { FabricRenderer } from '../renderer/fabric/fabric-renderer';
import {
  createGuidelinesPlugin,
  createImageFiltersPlugin,
  createImageStrokePlugin,
  createRulerPlugin,
} from '../plugins/fabric/handlers';

describe('v2 全功能端到端集成测试（对齐 demo-v2 所有功能点）', () => {
  it('串联：添加矩形与图片 → 全选 → 组合/解组 → 图片描边与滤镜 → 撤销/重做 → 多页切换', async () => {
    const editor = createEditor({
      width: 720,
      height: 480,
      renderer: new FabricRenderer({ width: 720, height: 480 }),
      plugins: [
        createFabricEffectsPlugin(),
        createGuidelinesPlugin(),
        createRulerPlugin(),
        createImageStrokePlugin(),
        createImageFiltersPlugin(),
      ],
    });

    // 1. 添加矩形与图片
    editor.commands.addRect({ id: 'r1', x: 80, y: 80, width: 160, height: 100, fill: '#2563eb' });
    editor.commands.addImage({ id: 'img1', src: 'data:image/png;base64,abc', x: 300, y: 120, width: 200, height: 134 });
    expect(editor.getState().document.pages[0].children).toHaveLength(2);

    // 2. 全选命令（对应 Cmd/Ctrl + A）
    editor.commands.selectAll();
    expect(editor.getState().session.selectionIds).toEqual(['r1', 'img1']);

    // 3. 组合与解组
    const groupId = editor.commands.groupSelection('g-all');
    expect(groupId).toBe('g-all');
    expect(editor.getState().document.pages[0].children).toHaveLength(1);
    expect(editor.getState().document.pages[0].children[0].type).toBe('group');

    editor.commands.ungroupSelection();
    expect(editor.getState().document.pages[0].children.map(c => c.id).sort()).toEqual(['img1', 'r1']);

    // 4. 图片描边与滤镜（通过统一事务写入，支持撤销/重做）
    editor.commands.applyImageStroke('img1', '#ef4444', 6);
    editor.commands.applyImageFilters('img1', [{ type: 'Grayscale' }]);
    const imgAfter = editor.getState().document.pages[0].children.find(c => c.id === 'img1');
    expect(imgAfter).toMatchObject({ stroke: '#ef4444', strokeWidth: 6, filters: [{ type: 'Grayscale' }] });

    // 撤销滤镜
    editor.commands.undo();
    const imgUndo = editor.getState().document.pages[0].children.find(c => c.id === 'img1') as any;
    expect(imgUndo.filters).toBeUndefined();
    expect(imgUndo.strokeWidth).toBe(6);

    // 重做滤镜
    editor.commands.redo();
    const imgRedo = editor.getState().document.pages[0].children.find(c => c.id === 'img1') as any;
    expect(imgRedo.filters).toEqual([{ type: 'Grayscale' }]);

    // 5. 多页新增与切换
    editor.commands.addPage({
      id: 'page-2',
      name: 'Page 2',
      width: 720,
      height: 480,
      background: '#ffffff',
      children: [],
    });
    editor.commands.setActivePage('page-2');
    expect(editor.getState().session.activePageId).toBe('page-2');
    expect(editor.getState().session.selectionIds).toEqual([]);

    await editor.destroy();
  });

  it('热键插件在模拟 window.keydown 下真实触发 Cmd+A 全选、Cmd+Z 撤销与 Delete 删除', async () => {
    const listeners = new Map<string, Set<(e: any) => void>>();
    const mockWindow = {
      addEventListener: vi.fn((type: string, fn: (e: any) => void) => {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(fn);
      }),
      removeEventListener: vi.fn((type: string, fn: (e: any) => void) => {
        listeners.get(type)?.delete(fn);
      }),
    };
    const origWindow = (globalThis as any).window;
    (globalThis as any).window = mockWindow;

    try {
      const editor = createEditor();
      editor.commands.addRect({ id: 'r1', x: 10, y: 10 });
      editor.commands.addRect({ id: 'r2', x: 50, y: 50 });

      const dispatch = (init: Partial<KeyboardEvent>) => {
        const evt = {
          key: '',
          metaKey: false,
          ctrlKey: false,
          shiftKey: false,
          target: null,
          preventDefault: vi.fn(),
          ...init,
        };
        for (const fn of listeners.get('keydown') ?? []) fn(evt);
        return evt;
      };

      // Cmd + A 全选
      const eSelect = dispatch({ key: 'a', metaKey: true });
      expect(eSelect.preventDefault).toHaveBeenCalled();
      expect(editor.getState().session.selectionIds).toEqual(['r1', 'r2']);

      // Delete 删除选中元素
      const eDel = dispatch({ key: 'Backspace' });
      expect(eDel.preventDefault).toHaveBeenCalled();
      expect(editor.getState().document.pages[0].children).toHaveLength(0);

      // Cmd + Z 撤销删除
      const eUndo = dispatch({ key: 'z', metaKey: true });
      expect(eUndo.preventDefault).toHaveBeenCalled();
      expect(editor.getState().document.pages[0].children).toHaveLength(2);

      await editor.destroy();
      expect(listeners.get('keydown')?.size ?? 0).toBe(0);
    } finally {
      (globalThis as any).window = origWindow;
    }
  });
});
