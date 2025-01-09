import clsx from 'clsx';
import Heading from '@theme/Heading';
import styles from './styles.module.css';

const FeatureList = [
  {
    title: '简洁易用',
    Svg: require('@site/static/img/undraw_docusaurus_mountain.svg').default,
    description: <>以轻量、简洁为主的图形编辑器，而非大而全的在线PS类的重行设计工具。</>,
  },
  {
    title: '功能齐全',
    Svg: require('@site/static/img/undraw_docusaurus_tree.svg').default,
    description: <>自定义模板、渐变、自定义字体等功能，满足轻量图片编辑场景。</>,
  },
  {
    title: '免费开源',
    Svg: require('@site/static/img/undraw_docusaurus_react.svg').default,
    description: <>编辑器免费开源，我们坚信优秀的软件应该让所有人受益，您可以自由使用、修改和分发，一起共建。</>,
  },
];

function Feature({ Svg, title, description }) {
  return (
    <div className={clsx('col col--4')}>
      <div className="text--center">
        <Svg className={styles.featureSvg} role="img" />
      </div>
      <div className="text--center padding-horiz--md">
        <Heading as="h3">{title}</Heading>
        <p>{description}</p>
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
