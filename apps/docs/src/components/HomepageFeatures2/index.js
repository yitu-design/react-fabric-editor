import clsx from 'clsx';
import Heading from '@theme/Heading';
import Translate from '@docusaurus/Translate';
import styles from './styles.module.css';

const FeatureList = [
  {
    titleId: 'home.features2.lowCost.title',
    titleDefault: '成本更低',
    Svg: require('@site/static/img/undraw_Savings_dwkw.svg').default,
    descId: 'home.features2.lowCost.desc',
    descDefault: '从零搭建一个完整的画布编辑器成本非常高。直接使用一套稳定、成熟的解决方案，可以为你节省大量时间和预算。',
  },
  {
    titleId: 'home.features2.fast.title',
    titleDefault: '快速开发',
    Svg: require('@site/static/img/undraw_speed_test_wxl0.svg').default,
    descId: 'home.features2.fast.desc',
    descDefault: 'Ydesign 的目标就是帮助你快速构建一款画布编辑器应用，让新业务功能尽快上线。无需等待，今天就能交付。',
  },
  {
    titleId: 'home.features2.quality.title',
    titleDefault: '质量可靠',
    Svg: require('@site/static/img/undraw_result_5583.svg').default,
    descId: 'home.features2.quality.desc',
    descDefault: 'Ydesign 的能力沉淀自数十个类似产品的实战经验，稳定可靠。',
  },
];

function Feature({ Svg, titleId, titleDefault, descId, descDefault }) {
  return (
    <div className={clsx('col col--4')}>
      <div className="text--center">
        <Svg className={styles.featureSvg} role="img" />
      </div>
      <div className="text--center padding-horiz--md">
        <Heading as="h3">
          <Translate id={titleId}>{titleDefault}</Translate>
        </Heading>
        <p>
          <Translate id={descId}>{descDefault}</Translate>
        </p>
      </div>
    </div>
  );
}

export default function HomepageFeatures() {
  return (
    <section className={styles.features}>
      <div className="container">
        <div className="row">
          {FeatureList.map((props, idx) => (
            <Feature key={idx} {...props} />
          ))}
        </div>
      </div>
    </section>
  );
}
