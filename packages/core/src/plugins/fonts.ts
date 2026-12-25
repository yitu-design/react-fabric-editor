import { deepClone } from '../document/document';
import { collectFontFamilies, getMissingFonts, listFonts, type FontOption } from '../models/fonts';
import type { FontResource } from '../models/schema';
import { definePlugin, type EditorPlugin } from '../plugin/types';

export interface FontsPluginOptions {
  /** 业务侧提供的可选字体；文字用到时自动写入文档，导出的文件可以独立还原 */
  catalog?: readonly FontResource[];
}

/** 字体插件（与渲染器无关）：字体目录、文档字体的增删与预加载 */
export function createFontsPlugin(options: FontsPluginOptions = {}): EditorPlugin {
  return definePlugin({
    name: 'fonts',
    setup(ctx) {
      let catalog = deepClone([...(options.catalog ?? [])]);
      ctx.getRenderer()?.registerFonts?.(catalog);

      // 宿主可能在初始化之后才拿到字体目录。只更新可选资源，使用字体时再随编辑写入文档。
      ctx.registerCommand('setFontCatalog', (fonts: readonly FontResource[]) => {
        catalog = deepClone([...fonts]);
        ctx.getRenderer()?.registerFonts?.(catalog);
      });

      ctx.registerNormalizer(doc => {
        const missing = getMissingFonts(doc, catalog);
        if (missing.length === 0) return [];
        doc.fonts = [...doc.fonts, ...deepClone(missing)];
        return [{ type: 'fonts:replace', fonts: doc.fonts }];
      });

      ctx.registerCommand('getFonts', (): FontOption[] => listFonts(ctx.getState().document, catalog));

      // 同名字体会被替换
      ctx.registerCommand('addFont', (font: FontResource) => {
        if (!font?.fontFamily) throw new Error('addFont requires "fontFamily"');
        const { fonts } = ctx.getState().document;
        const index = fonts.findIndex(item => item.fontFamily === font.fontFamily);
        ctx.transaction(tx => tx.setFonts(index < 0 ? [...fonts, font] : fonts.map((item, i) => (i === index ? font : item))));
      });

      // 仍有文字使用时不删除，返回 false
      ctx.registerCommand('removeFont', (fontFamily: string): boolean => {
        const { fonts, pages } = ctx.getState().document;
        if (!fonts.some(font => font.fontFamily === fontFamily)) return false;
        if (collectFontFamilies(pages.flatMap(page => page.children)).has(fontFamily)) return false;
        ctx.transaction(tx => tx.setFonts(fonts.filter(font => font.fontFamily !== fontFamily)));
        return true;
      });

      // 用于字体列表预览；加载失败时 reject
      ctx.registerCommand('loadFont', async (fontFamily: string): Promise<void> => {
        await ctx.getRenderer()?.loadFont?.(fontFamily);
      });
    },
  });
}
