import { Wallet, Zap, ShieldCheck } from 'lucide-react';
import HomepageSection from '@site/src/components/HomepageSection';
import HomepageFeatureCards from '@site/src/components/HomepageFeatureCards';

const items = [
  {
    titleId: 'home.features2.lowCost.title',
    titleDefault: '成本更低',
    Icon: Wallet,
    accent: 'emerald',
    descId: 'home.features2.lowCost.desc',
    descDefault:
      '从零搭建一个完整的画布编辑器成本非常高。直接使用一套稳定、成熟的解决方案，可以为你节省大量时间和预算。',
  },
  {
    titleId: 'home.features2.fast.title',
    titleDefault: '快速开发',
    Icon: Zap,
    accent: 'amber',
    descId: 'home.features2.fast.desc',
    descDefault:
      'Ydesign 的目标就是帮助你快速构建一款画布编辑器应用，让新业务功能尽快上线。无需等待，今天就能交付。',
  },
  {
    titleId: 'home.features2.quality.title',
    titleDefault: '质量可靠',
    Icon: ShieldCheck,
    accent: 'indigo',
    descId: 'home.features2.quality.desc',
    descDefault: 'Ydesign 的能力沉淀自数十个类似产品的实战经验，稳定可靠。',
  },
];

export default function HomepageFeatures2() {
  return (
    <HomepageSection
      variant="muted"
      kickerId="page.home.section2.kicker"
      kickerDefault="Why Ydesign"
      titleId="page.home.section2.title"
      titleDefault="为什么选择 Ydesign？"
      subtitleId="page.home.section2.subtitle"
      subtitleDefault="把画布底层复杂度交给我们，你的团队专注产品差异化和业务增长。"
    >
      <HomepageFeatureCards items={items} />
    </HomepageSection>
  );
}
