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
        <div className="hero__subtitle" style={{ fontSize: '1.3em', fontWeight: 300, padding: '30px 30px 30px 30px' }}>
          <Translate id="page.home.hero.tagline" description="The tagline shown on the homepage hero banner">
            可定制的画布编辑器 SDK，帮助你快速搭建属于自己的设计工具。
          </Translate>
        </div>
        <div className={styles.buttons}>
          <Link className="button button--secondary button--lg" to="/docs/overview">
            <Translate id="page.home.hero.cta.primary" description="The primary CTA button text on the homepage hero banner">
              开始使用
            </Translate>
          </Link>
          <Link
            className={clsx('button button--outline button--secondary button--lg', styles.secondaryButton)}
            to="https://yitu-design.com/studio/"
          >
            <Translate id="page.home.hero.cta.secondary" description="The secondary CTA button text on the homepage hero banner">
              马上体验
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
      title={translate({
        id: 'page.home.meta.title',
        message: `欢迎使用 ${siteConfig.title}`,
        description: 'The meta title of the homepage',
      })}
      description={translate({
        id: 'page.home.meta.description',
        message: '用于构建自定义画布编辑器的 SDK',
        description: 'The meta description of the homepage',
      })}
    >
      <HomepageHeader />
      <main>
        <div className={styles.featuresTitle} style={{ fontSize: 24, fontWeight: 600 }}>
          <Translate id="page.home.section1.title" description="Homepage section title: where to use">
            Ydesign 可以用在哪些场景？
          </Translate>
        </div>
        <HomepageFeatures1 />
      </main>
      <main>
        <div className={styles.featuresTitle} style={{ fontSize: 24, fontWeight: 600 }}>
          <Translate id="page.home.section2.title" description="Homepage section title: why use">
            为什么选择 Ydesign？
          </Translate>
        </div>
        <HomepageFeatures2 />
      </main>
      <main>
        <div className={styles.featuresTitle} style={{ fontSize: 24, fontWeight: 600 }}>
          <Translate id="page.home.section3.title" description="Homepage section title: good for developers">
            为开发者而生
          </Translate>
        </div>
        <HomepageFeatures3 />
      </main>
    </Layout>
  );
}
