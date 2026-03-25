import clsx from 'clsx';
import Heading from '@theme/Heading';
import styles from './styles.module.css';

const FeatureList = [
  {
    title: 'Low cost',
    Svg: require('@site/static/img/undraw_Savings_dwkw.svg').default,
    description: (
      <>
        Building full canvas editor is hard. You will save tens or hundreds of thousands dollars if you will just use solid and already working
        solution.
      </>
    ),
  },
  {
    title: 'Fast development',
    Svg: require('@site/static/img/undraw_speed_test_wxl0.svg').default,
    description: (
      <>
        Ydesign was designed to easily build a canvas editor application and used to get your new business feature quickly. Don't waste time. Ship new
        feature today!
      </>
    ),
  },
  {
    title: 'High quality',
    Svg: require('@site/static/img/undraw_result_5583.svg').default,
    description: <>Ydesign is made from experience of tens of similar applications.</>,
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
