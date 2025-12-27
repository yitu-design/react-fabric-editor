/**
 * 快捷键管理
 */
class ShortcutManager {
  isCtrlKey(event: WheelEvent) {
    return event.ctrlKey || event.metaKey;
  }

  //delete
  isDelete(event: KeyboardEvent) {
    return event.key === 'Delete' || event.key === 'Backspace';
  }
}

export default new ShortcutManager();
