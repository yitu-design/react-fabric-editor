import { describe, expect, it } from 'vitest';
import { createEditor, getFontSources, listFonts, type FontResource } from '../headless';

const catalog: FontResource[] = [
  { fontFamily: 'Brand', name: '品牌体', url: '/brand.woff2' },
  { fontFamily: 'Other', url: '/other.woff2' },
];
const create = () => createEditor({ defaultPlugins: { fonts: { catalog } } });
const families = (editor: ReturnType<typeof create>) => editor.toJSON().fonts.map(font => font.fontFamily);

describe('字体', () => {
  it('用到字体目录中的字体时写入文档，与该操作同一条历史', () => {
    const editor = create();
    editor.commands.addText({ id: 't', text: 'Hi' });
    expect(families(editor)).toEqual([]);
    editor.select(['t']);
    const changes: string[] = [];
    editor.on('document:changed', event => changes.push(...event.changes.map(change => change.type)));
    editor.commands.setTextStyle({ fontFamily: 'Brand' });
    expect(editor.toJSON().fonts).toEqual([catalog[0]]);
    expect(changes).toEqual(['element:update', 'fonts:replace']);
    editor.commands.undo();
    expect(families(editor)).toEqual([]);
    expect(editor.getState().document.pages[0].children[0]).toMatchObject({ fontFamily: 'sans-serif' });
    editor.commands.redo();
    expect(families(editor)).toEqual(['Brand']);
  });

  it('组内文字与局部样式用到的字体也会写入；载入缺少字体地址的文件时补上', () => {
    const editor = create();
    editor.commands.addText({ id: 'a', text: 'Hi', styles: [{ start: 0, end: 1, style: { fontFamily: 'Other' } }] });
    editor.commands.addText({ id: 'b', text: 'Hi', fontFamily: '"Brand", serif' });
    editor.select(['a', 'b']);
    editor.commands.groupSelection();
    expect(families(editor).sort()).toEqual(['Brand', 'Other']);

    const file = { ...editor.toJSON(), fonts: [] };
    const next = create();
    next.loadDocument(file);
    expect(families(next).sort()).toEqual(['Brand', 'Other']);
    expect(next.getState().history.canUndo).toBe(false);
    expect(createEditor({ document: file, defaultPlugins: { fonts: { catalog } } }).toJSON().fonts).toHaveLength(2);
  });

  it('文档内已有的同名字体不被目录覆盖，新旧格式往返保留', () => {
    const editor = create();
    const own = { fontFamily: 'Brand', url: '/own.woff2', vendor: { id: 1 } };
    editor.commands.addFont(own);
    editor.commands.addText({ id: 't', text: 'Hi', fontFamily: 'Brand' });
    expect(editor.toJSON().fonts).toEqual([own]);
    const next = createEditor();
    next.loadDocument(editor.toLegacyJSON());
    expect(next.toJSON().fonts).toEqual([own]);
  });

  it('addFont 替换同名字体；removeFont 不删除使用中的字体', () => {
    const editor = create();
    editor.commands.addFont({ fontFamily: 'A', url: '/1.woff2' });
    editor.commands.addFont({ fontFamily: 'A', url: '/2.woff2' });
    expect(editor.toJSON().fonts).toEqual([{ fontFamily: 'A', url: '/2.woff2' }]);
    editor.commands.addText({ id: 't', text: 'Hi', fontFamily: 'A' });
    expect(editor.commands.removeFont('A')).toBe(false);
    editor.commands.removeElement('t');
    expect(editor.commands.removeFont('A')).toBe(true);
    expect(editor.toJSON().fonts).toEqual([]);
    expect(() => editor.commands.addFont({ url: '/x' })).toThrow();
  });

  it('列表按 文档 → 目录 → 来源未知 排列，不含通用字体', () => {
    const editor = create();
    editor.commands.addText({ id: 'a', text: 'Hi', fontFamily: 'Other' });
    editor.commands.addText({ id: 'b', text: 'Hi', fontFamily: 'Installed' });
    editor.commands.addText({ id: 'c', text: 'Hi' });
    expect(editor.commands.getFonts()).toEqual([
      { fontFamily: 'Other', name: 'Other', source: 'document' },
      { fontFamily: 'Brand', name: '品牌体', source: 'catalog' },
      { fontFamily: 'Installed', name: 'Installed', source: 'external' },
    ]);
    expect(listFonts(editor.toJSON(), [])).toHaveLength(2);
  });

  it('字形文件：url 与 styles 两种写法', () => {
    expect(getFontSources({ fontFamily: 'A', url: '/a b".woff2' })).toEqual([{ src: 'url("/a b\\".woff2")', fontStyle: 'normal', fontWeight: 'normal' }]);
    expect(getFontSources({ fontFamily: 'A', url: '/a', styles: [{ src: 'url(/b)', fontWeight: 700 }] })).toEqual([{ src: 'url(/b)', fontStyle: 'normal', fontWeight: '700' }]);
    expect(getFontSources({ fontFamily: 'A' })).toEqual([]);
  });
});
