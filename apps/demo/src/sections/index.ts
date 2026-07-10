import { DEFAULT_SECTIONS, type Section } from '@ydesign/react-editor/side-panel';
import { IdphotoSection } from './idphoto-section';
import { InpaintSection } from './inpaint-section';

/** Demo 完整面板列表：SDK 默认面板 + 业务自定义面板 */
export const DEMO_SECTIONS: Section[] = [...DEFAULT_SECTIONS, IdphotoSection, InpaintSection];

export function resolveSections(names?: string): Section[] {
  if (!names) return DEMO_SECTIONS;
  const set = new Set(names.split(',').map(s => s.trim()).filter(Boolean));
  return DEMO_SECTIONS.filter(s => set.has(s.name));
}

export { IdphotoSection } from './idphoto-section';
export { InpaintSection } from './inpaint-section';
