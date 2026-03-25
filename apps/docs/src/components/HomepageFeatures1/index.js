import clsx from 'clsx';
import Heading from '@theme/Heading';
import styles from './styles.module.css';

const FeatureList = [
  {
    title: 'Design apps',
    Svg: require('@site/static/img/undraw_moments_0y20.svg').default,
    description: <>Do you want to make an editor for social media images, presentations, business cards?</>,
  },
  {
    title: 'Printing company',
    Svg: require('@site/static/img/undraw_printing_invoices_5r4r.svg').default,
    description: <>Do you have a printing business, so your users can quickly make a design to print?</>,
  },
  {
    title: 'E-commerce',
    Svg: require('@site/static/img/undraw_web_shopping_dd4l.svg').default,
    description: <>Do you have a shop and you want to allow your clients customize their purchases. Like making their own T-shirt design?</>,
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
