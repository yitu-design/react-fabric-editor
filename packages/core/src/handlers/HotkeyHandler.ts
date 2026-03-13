import hotkeys, { KeyHandler } from 'hotkeys-js';

import Base from './Base';
import { HandlersOptions } from '../interface';

export interface HotkeyBinding {
  /** 快捷键组合，格式参考 hotkeys-js，如 'ctrl+a', 'delete, backspace' */
  hotkey: string;
  /** 回调函数 */
  handler: KeyHandler;
  /** 描述（可选，用于调试 / UI 展示） */
  description?: string;
}

class HotkeyHandler extends Base {
  /** 已注册的快捷键映射：key → { hotkey, handler, description } */
  private bindings = new Map<string, HotkeyBinding>();

  /** 事件绑定的目标元素（canvas wrapper），只在此元素获焦时响应快捷键 */
  private targetElement: HTMLElement;

  constructor(props: HandlersOptions) {
    super(props);
    this.targetElement = this.canvas.wrapperEl;
    this.initialize();
  }

  private initialize() {
    // 确保 wrapperEl 可以接收键盘事件
    this.targetElement.tabIndex = 1;
    this.targetElement.style.outline = 'none';

    // 让 hotkeys-js 在 fabric Textbox 编辑态（contentEditable）中也能响应
    // 功能键和组合键，但不拦截正常文字输入
    hotkeys.filter = event => {
      const target = event.target as HTMLElement;
      const tagName = target.tagName;

      // 焦点在 input / textarea / contentEditable 上时，
      // 只放行功能键（Delete, Backspace, Esc, 方向键）和带修饰符的组合键
      if (tagName === 'INPUT' || tagName === 'TEXTAREA' || target.isContentEditable) {
        const isFunctionKey =
          event.key === 'Delete' ||
          event.key === 'Backspace' ||
          event.key === 'Escape' ||
          event.key.startsWith('Arrow');
        const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
        return isFunctionKey || hasModifier;
      }

      return true;
    };

    // 注册内置默认快捷键
    this.registerDefaults();

    // 激活 editor scope
    hotkeys.setScope('editor');
  }

  // ─── 内置默认快捷键 ────────────────────────────────────────────

  private registerDefaults() {
    // 删除
    this.register({
      hotkey: 'delete, backspace',
      handler: event => {
        event.preventDefault();
        this.editor.objectsHandler.remove();
      },
      description: '删除选中对象',
    });

    // 全选
    this.register({
      hotkey: 'ctrl+a, command+a',
      handler: event => {
        event.preventDefault();
        this.editor.objectsHandler.select();
      },
      description: '全选',
    });

    // 撤销
    this.register({
      hotkey: 'ctrl+z, command+z',
      handler: event => {
        event.preventDefault();
        this.editor.historyHandler.undo();
      },
      description: '撤销',
    });

    // 重做
    this.register({
      hotkey: 'ctrl+shift+z, command+shift+z',
      handler: event => {
        event.preventDefault();
        this.editor.historyHandler.redo();
      },
      description: '重做',
    });

    // 成组
    this.register({
      hotkey: 'ctrl+g, command+g',
      handler: event => {
        event.preventDefault();
        this.editor.objectsHandler.group();
      },
      description: '成组',
    });

    // 解组
    this.register({
      hotkey: 'ctrl+shift+g, command+shift+g',
      handler: event => {
        event.preventDefault();
        this.editor.objectsHandler.ungroup();
      },
      description: '解组',
    });

    // 向上移动
    this.register({
      hotkey: 'up',
      handler: event => {
        event.preventDefault();
        this.editor.objectsHandler.arrowMoving({ direction: 'up', amount: 2 });
      },
      description: '向上移动',
    });
    // 向下移动
    this.register({
      hotkey: 'down',
      handler: event => {
        event.preventDefault();
        this.editor.objectsHandler.arrowMoving({ direction: 'down', amount: 2 });
      },
      description: '向下移动',
    });
    // 向左移动
    this.register({
      hotkey: 'left',
      handler: event => {
        event.preventDefault();
        this.editor.objectsHandler.arrowMoving({ direction: 'left', amount: 2 });
      },
      description: '向左移动',
    });
    // 向右移动
    this.register({
      hotkey: 'right',
      handler: event => {
        event.preventDefault();
        this.editor.objectsHandler.arrowMoving({ direction: 'right', amount: 2 });
      },
      description: '向右移动',
    });

    // 向上移动（大步）
    this.register({
      hotkey: 'shift+up',
      handler: event => {
        event.preventDefault();
        this.editor.objectsHandler.arrowMoving({ direction: 'up', amount: 15 });
      },
      description: '向上移动（大步）',
    });

    // 向下移动（大步）
    this.register({
      hotkey: 'shift+down',
      handler: event => {
        event.preventDefault();
        this.editor.objectsHandler.arrowMoving({ direction: 'down', amount: 15 });
      },
      description: '向下移动（大步）',
    });

    // 向左移动（大步）
    this.register({
      hotkey: 'shift+left',
      handler: event => {
        event.preventDefault();
        this.editor.objectsHandler.arrowMoving({ direction: 'left', amount: 15 });
      },
      description: '向左移动（大步）',
    });

    // 向右移动（大步）
    this.register({
      hotkey: 'shift+right',
      handler: event => {
        event.preventDefault();
        this.editor.objectsHandler.arrowMoving({ direction: 'right', amount: 15 });
      },
      description: '向右移动（大步）',
    });

    // esc
    this.register({
      hotkey: 'esc',
      handler: event => {
        event.preventDefault();
        this.editor.objectsHandler.deselect();
      },
      description: '取消选中',
    });
  }

  // ─── 公共 API ─────────────────────────────────────────────────

  /**
   * 注册一个快捷键。如果 hotkey 已存在则覆盖。
   *
   * **关键**：事件绑定在 `canvas.wrapperEl` 上，而非全局 document，
   * 只有当画布区域获得焦点时才会触发，不会和页面其他部分冲突。
   *
   * @example
   * ```ts
   * editor.hotkeyHandler.register({
   *   hotkey: 'ctrl+shift+e',
   *   handler: () => console.log('导出'),
   *   description: '导出画布',
   * });
   * ```
   */
  register(binding: HotkeyBinding) {
    const { hotkey, handler } = binding;

    // 如果已存在相同 hotkey，先解绑旧的
    if (this.bindings.has(hotkey)) {
      hotkeys.unbind(hotkey, this.bindings.get(hotkey)!.handler);
    }

    // 包装 handler：裁剪模式下跳过所有快捷键
    const wrappedHandler: KeyHandler = (event, hk) => {
      if (this.editor.imageCropHandler?.isCroping()) {
        return;
      }
      handler(event, hk);
    };

    // ⭐ 核心：element 指定为 canvas.wrapperEl，只监听此元素上的键盘事件
    hotkeys(hotkey, { scope: 'editor', element: this.targetElement }, wrappedHandler);
    this.bindings.set(hotkey, { ...binding, handler: wrappedHandler });
  }

  /**
   * 批量注册快捷键
   */
  registerAll(bindings: HotkeyBinding[]) {
    for (const binding of bindings) {
      this.register(binding);
    }
  }

  /**
   * 注销指定快捷键
   *
   * @example
   * ```ts
   * editor.hotkeyHandler.unregister('ctrl+shift+e');
   * ```
   */
  unregister(hotkey: string) {
    const binding = this.bindings.get(hotkey);
    if (binding) {
      hotkeys.unbind(hotkey, binding.handler);
      this.bindings.delete(hotkey);
    }
  }

  /**
   * 注销全部快捷键
   */
  unregisterAll() {
    for (const [, binding] of this.bindings) {
      hotkeys.unbind(binding.hotkey, binding.handler);
    }
    this.bindings.clear();
  }

  /**
   * 获取所有已注册的快捷键信息（可用于 UI 展示快捷键列表）
   */
  getBindings(): HotkeyBinding[] {
    return Array.from(this.bindings.values());
  }

  /**
   * 启用快捷键（切回 editor scope）
   */
  enable() {
    hotkeys.setScope('editor');
  }

  /**
   * 禁用快捷键（切到空 scope）
   */
  disable() {
    hotkeys.setScope('disabled');
  }

  /**
   * 销毁，解绑所有快捷键
   */
  destroy() {
    this.unregisterAll();
    hotkeys.deleteScope('editor');
  }
}

export default HotkeyHandler;
