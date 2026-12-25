import { expect, it } from 'vitest';
import { createEditor, type DesignElement, type EditorDocument } from '../headless';

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

/** 每次提交后冻结文档，任何原地修改都会抛错 */
function setup() {
  const editor = createEditor({ width: 400, height: 300 });
  editor.commands.addRect({ id: 'a', width: 10, height: 10 });
  editor.commands.addRect({ id: 'b', width: 10, height: 10 });
  const first = editor.getState().document.pages[0].id;
  editor.commands.addPage({ id: 'p2', name: 'P2', width: 400, height: 300, background: '#fff', children: [] });
  editor.setActivePage(first);
  deepFreeze(editor.getState().document);
  editor.subscribe(() => void deepFreeze(editor.getState().document));
  const doc = () => editor.getState().document;
  return { editor, doc };
}

it('修改一个元素只替换该元素及其所在页面', () => {
  const { editor, doc } = setup();
  const before = doc();
  editor.commands.updateElement('a', { opacity: 0.5 });
  const after = doc();
  expect(after).not.toBe(before);
  expect(after.pages[0].children[0]).not.toBe(before.pages[0].children[0]);
  expect(after.pages[0].children[1]).toBe(before.pages[0].children[1]);
  expect(after.pages[1]).toBe(before.pages[1]);
  expect(after.fonts).toBe(before.fonts);
});

it('修改页面背景保留图层列表，修改文档设置保留全部页面', () => {
  const { editor, doc } = setup();
  const before = doc();
  editor.commands.updatePage({ background: '#ff0000' });
  expect(doc().pages[0].children).toBe(before.pages[0].children);
  const painted = doc();
  editor.transaction(tx => tx.setDocumentSettings({ dpi: 300 }));
  expect(doc().pages).toBe(painted.pages);
});

it('撤销和重做恢复内容，未改动的元素保持引用', () => {
  const { editor, doc } = setup();
  const before = doc();
  editor.commands.updateElement('a', { opacity: 0.5 });
  editor.commands.undo();
  expect(doc()).toEqual(before);
  expect(doc().pages[0].children[1]).toBe(before.pages[0].children[1]);
  editor.commands.redo();
  expect(doc().pages[0].children[0].opacity).toBe(0.5);
});

it('增删、排序、成组和多页操作都不改动已提交的文档', () => {
  const { editor, doc } = setup();
  const history: Array<[EditorDocument, string]> = [];
  const run = (action: () => unknown) => {
    history.push([doc(), JSON.stringify(doc())]);
    action();
  };
  run(() => editor.commands.reorderElement('a', 1));
  run(() => editor.select(['a', 'b']));
  run(() => editor.commands.groupSelection('g'));
  run(() => editor.select(['g']));
  run(() => editor.commands.setSelectionStyle({ fill: '#00ff00' }));
  run(() => editor.commands.rotateSelection(30));
  run(() => editor.commands.ungroupSelection());
  run(() => editor.commands.removeElement('b'));
  run(() => editor.commands.movePage(0, 1));
  for (const [snapshot, json] of history) expect(JSON.stringify(snapshot)).toBe(json);
  while (editor.commands.undo());
  expect(doc().pages.flatMap(page => page.children.map((el: DesignElement) => el.id))).toEqual([]);
});
