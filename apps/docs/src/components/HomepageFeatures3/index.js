import { Boxes, Layers, Code } from 'lucide-react';
import HomepageSection from '@site/src/components/HomepageSection';
import HomepageFeatureCards from '@site/src/components/HomepageFeatureCards';

const items = [
  {
    titleId: 'home.features3.modular.title',
    titleDefault: '模块化组件',
    Icon: Boxes,
    accent: 'violet',
    descId: 'home.features3.modular.desc',
    descDefault: 'Ydesign 提供了丰富的 JS 模块与 React 组件，让你可以在一天之内搭建起一个可用版本。',
  },
  {
    titleId: 'home.features3.full.title',
    titleDefault: '完整的画布编辑能力',
    Icon: Layers,
    accent: 'sky',
    descId: 'home.features3.full.desc',
    descDefault:
      'Ydesign 内置构建专业设计工具所需的全部能力：元素选择、文本样式、图片滤镜、撤销与重做、智能裁剪等等。',
  },
  {
    titleId: 'home.features3.api.title',
    titleDefault: '简洁的 API',
    Icon: Code,
    accent: 'slate',
    descId: 'home.features3.api.desc',
    descDefault: 'Ydesign 在内部封装了大量复杂度，对外保留一套干净而强大的 API，供开发者调用。',
  },
];

export default function HomepageFeatures3() {
  return (
    <HomepageSection
      variant="developer"
      kickerId="page.home.section3.kicker"
      kickerDefault="For Developers"
      titleId="page.home.section3.title"
      titleDefault="为开发者而生"
      subtitleId="page.home.section3.subtitle"
      subtitleDefault="可组装、可裁剪、可扩展 —— 从最小 Workspace 到完整编辑器，按需接入。"
    >
      <HomepageFeatureCards items={items} />
    </HomepageSection>
  );
}
