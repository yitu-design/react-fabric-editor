/**
 * 快捷键管理
 */
class ShortcutManager {
  isCtrlKey(event: WheelEvent) {
    return event.ctrlKey || event.metaKey;
  }
}

export default new ShortcutManager();
