import { LayoutTemplate, Printer, Shirt } from 'lucide-react';
import HomepageSection from '@site/src/components/HomepageSection';
import HomepageFeatureCards from '@site/src/components/HomepageFeatureCards';

const items = [
  {
    titleId: 'home.features1.design.title',
    titleDefault: '设计类应用',
    Icon: LayoutTemplate,
    accent: 'sky',
    descId: 'home.features1.design.desc',
    descDefault: '想做一个社交媒体图片、演示稿、名片等场景的在线编辑器？',
  },
  {
    titleId: 'home.features1.printing.title',
    titleDefault: '印刷行业',
    Icon: Printer,
    accent: 'amber',
    descId: 'home.features1.printing.desc',
    descDefault: '你有自己的印刷业务，希望用户能够快速完成可打印的设计？',
  },
  {
    titleId: 'home.features1.ecommerce.title',
    titleDefault: '电商场景',
    Icon: Shirt,
    accent: 'rose',
    descId: 'home.features1.ecommerce.desc',
    descDefault: '你经营的是电商店铺，想让用户自助设计商品，比如定制自己的 T 恤图案？',
  },
];

export default function HomepageFeatures1() {
  return (
    <HomepageSection
      variant="default"
      kickerId="page.home.section1.kicker"
      kickerDefault="Use Cases"
      titleId="page.home.section1.title"
      titleDefault="Ydesign 可以用在哪些场景？"
      subtitleId="page.home.section1.subtitle"
      subtitleDefault="从内容创作到印刷与定制电商，同一套画布引擎都能接入你的业务工作流。"
    >
      <HomepageFeatureCards items={items} />
    </HomepageSection>
  );
}
