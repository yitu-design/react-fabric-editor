import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Translate, { translate } from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import HomepageFeatures1 from '@site/src/components/HomepageFeatures1';
import HomepageFeatures2 from '@site/src/components/HomepageFeatures2';
import HomepageFeatures3 from '@site/src/components/HomepageFeatures3';

import Heading from '@theme/Heading';
import styles from './index.module.css';

function HomepageHeader() {
  const { siteConfig } = useDocusaurusContext();
  return (
    <header className={clsx('hero hero--primary', styles.heroBanner)}>
      <div className="container">
        <Heading as="h1" className="hero__title">
          {siteConfig.title}
        </Heading>
        <h2 className="hero__subtitle" style={{ fontSize: '1.3em', fontWeight: 300 }}>
          <Translate id="page.home.meta.description" description="The CTA button text on the homepage hero banner">
            {siteConfig.tagline}
          </Translate>
        </h2>
        <div className={styles.buttons}>
          <Link className="button button--secondary button--lg" to="/docs/overview">
            <Translate id="page.home.hero.cta" description="The CTA button text on the homepage hero banner">
              Get Started
            </Translate>
          </Link>
        </div>
      </div>
    </header>
  );
}

export default function Home() {
  const { siteConfig } = useDocusaurusContext();
  return (
    <Layout
      title={translate({ id: 'page.home.meta.title', message: `Hello from ${siteConfig.title}`, description: 'The meta title of the homepage' })}
      description={translate({
        id: 'page.home.meta.description',
        message: 'Description will go into a meta tag in <head />',
        description: 'The meta description of the homepage',
      })}
    >
      <HomepageHeader />
      <main>
        <h2>Where to use Ydesign?</h2>
        <HomepageFeatures1 />
      </main>
      <main>
        <h2>Why use Ydesign?</h2>
        <HomepageFeatures2 />
      </main>
      <main>
        <h2>good for developers</h2>
        <HomepageFeatures3 />
      </main>
    </Layout>
  );
}
