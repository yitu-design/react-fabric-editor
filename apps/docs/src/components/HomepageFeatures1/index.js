import clsx from 'clsx';
import Heading from '@theme/Heading';
import Translate from '@docusaurus/Translate';
import styles from './styles.module.css';

const FeatureList = [
  {
    titleId: 'home.features1.design.title',
    titleDefault: '设计类应用',
    Svg: require('@site/static/img/undraw_moments_0y20.svg').default,
    descId: 'home.features1.design.desc',
    descDefault: '想做一个社交媒体图片、演示稿、名片等场景的在线编辑器？',
  },
  {
    titleId: 'home.features1.printing.title',
    titleDefault: '印刷行业',
    Svg: require('@site/static/img/undraw_printing_invoices_5r4r.svg').default,
    descId: 'home.features1.printing.desc',
    descDefault: '你有自己的印刷业务，希望用户能够快速完成可打印的设计？',
  },
  {
    titleId: 'home.features1.ecommerce.title',
    titleDefault: '电商场景',
    Svg: require('@site/static/img/undraw_web_shopping_dd4l.svg').default,
    descId: 'home.features1.ecommerce.desc',
    descDefault: '你经营的是电商店铺，想让用户自助设计商品，比如定制自己的 T 恤图案？',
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
