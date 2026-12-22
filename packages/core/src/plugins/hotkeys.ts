import { definePlugin, type EditorPlugin, type PluginContext } from '../plugin/types';

/** 返回 false 表示未处理：不阻止浏览器默认行为 */
export type HotkeyHandler = (ctx: PluginContext, event: KeyboardEvent) => unknown;

export interface HotkeysPluginOptions {
  /**
   * 追加或覆盖快捷键；设为 false 则禁用对应的默认快捷键。
   * 组合键写法：修饰键按 `mod/ctrl`、`alt`、`shift` 的顺序，再接 `KeyboardEvent.key` 的小写形式，
   * 如 `mod+shift+g`、`arrowup`。`mod` 同时匹配 ⌘ 与 Ctrl，`ctrl` 只匹配 Ctrl。
   */
  bindings?: Record<string, HotkeyHandler | false>;
}

/** 方向键步长，按住 Shift 时使用大步长 */
const NUDGE_STEP = 2;
const NUDGE_STEP_LARGE = 15;

const hasSelection = (ctx: PluginContext) => ctx.getState().session.selectionIds.length > 0;

const command =
  (name: string): HotkeyHandler =>
  ctx => {
    ctx.executeCommand?.(name);
  };

/** 仅在有选中元素时生效，否则保留浏览器默认行为 */
const selectionCommand =
  (name: string): HotkeyHandler =>
  ctx => {
    if (!hasSelection(ctx)) return false;
    ctx.executeCommand?.(name);
  };

const nudge =
  (dx: number, dy: number): HotkeyHandler =>
  ctx => {
    if (!hasSelection(ctx)) return false;
    // 连续按键合并为一条历史
    ctx.executeCommand?.('moveSelection', dx, dy, `nudge:${ctx.getState().session.selectionIds.join(',')}`);
  };

const DEFAULT_BINDINGS: Record<string, HotkeyHandler> = {
  'mod+a': command('selectAll'),
  'mod+z': command('undo'),
  'mod+shift+z': command('redo'),
  'ctrl+y': command('redo'),
  'mod+d': selectionCommand('duplicateSelection'),
  'mod+g': selectionCommand('groupSelection'),
  'mod+shift+g': selectionCommand('ungroupSelection'),
  delete: selectionCommand('deleteSelection'),
  backspace: selectionCommand('deleteSelection'),
  escape: ctx => (hasSelection(ctx) ? ctx.select([]) : false),
  arrowup: nudge(0, -NUDGE_STEP),
  arrowdown: nudge(0, NUDGE_STEP),
  arrowleft: nudge(-NUDGE_STEP, 0),
  arrowright: nudge(NUDGE_STEP, 0),
  'shift+arrowup': nudge(0, -NUDGE_STEP_LARGE),
  'shift+arrowdown': nudge(0, NUDGE_STEP_LARGE),
  'shift+arrowleft': nudge(-NUDGE_STEP_LARGE, 0),
  'shift+arrowright': nudge(NUDGE_STEP_LARGE, 0),
};

/** 不接受文字输入的控件：组合键仍交给编辑器，单键（如方向键调滑杆）留给控件自身 */
const NON_TEXT_INPUTS = new Set(['range', 'checkbox', 'radio', 'color', 'button', 'submit', 'reset', 'file']);

function isHandledByControl(event: KeyboardEvent): boolean {
  const el = event.target as HTMLElement | null;
  if (!el || typeof el.tagName !== 'string') return false;
  const tag = el.tagName.toUpperCase();
  if (tag === 'INPUT' && NON_TEXT_INPUTS.has((el as HTMLInputElement).type)) {
    return !(event.metaKey || event.ctrlKey);
  }
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
}

function findBinding(event: KeyboardEvent, bindings: Record<string, HotkeyHandler | false>) {
  const rest = `${event.altKey ? 'alt+' : ''}${event.shiftKey ? 'shift+' : ''}${event.key.toLowerCase()}`;
  if (event.ctrlKey && !event.metaKey && `ctrl+${rest}` in bindings) return bindings[`ctrl+${rest}`];
  return bindings[event.metaKey || event.ctrlKey ? `mod+${rest}` : rest];
}

/**
 * 通用快捷键插件（浏览器环境下自动绑定，Node 无头环境下安全跳过）。
 * 焦点在文字输入控件内、正在裁剪图片或拖拽绘制时不响应。
 */
export function createHotkeysPlugin(options: HotkeysPluginOptions = {}): EditorPlugin {
  const bindings = { ...DEFAULT_BINDINGS, ...options.bindings };

  return definePlugin({
    name: 'hotkeys',
    setup(ctx) {
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;

      const onKeyDown = (event: KeyboardEvent) => {
        if (!event.key || isHandledByControl(event)) return;
        const overlay = ctx.getState().session.overlay;
        if (overlay?.croppingElementId || overlay?.drawing) return;
        const handler = findBinding(event, bindings);
        if (handler && handler(ctx, event) !== false) event.preventDefault();
      };

      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    },
  });
}
