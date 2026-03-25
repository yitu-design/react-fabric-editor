import clsx from 'clsx';
import Heading from '@theme/Heading';
import styles from './styles.module.css';

const FeatureList = [
  {
    title: 'Modular components',
    Svg: require('@site/static/img/undraw_design_notes_8dmv.svg').default,
    description: <>Ydesign is a large set of js modules and React components, so you can bootstrap a working version in a day.</>,
  },
  {
    title: 'Full featured canvas editor',
    Svg: require('@site/static/img/undraw_abstract_x68e.svg').default,
    description: (
      <>
        Ydesign has all the features for building rich design tools: selection, text styles, image filters, undo/redo, smart cropping, and much more.
      </>
    ),
  },
  {
    title: 'Simple API',
    Svg: require('@site/static/img/undraw_dev_productivity_umsq.svg').default,
    description: <>Ydesign hide as much complexity from you as possible. So you can use clean yet powerful API.</>,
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
    <section className={styles.features} style={{ paddingBottom: 150 }}>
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
