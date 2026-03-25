import Translate, { translate } from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';

export default function Pricing() {
  const { siteConfig } = useDocusaurusContext();
  return (
    <Layout
      title={translate({
        id: 'page.pricing.meta.title',
        message: `Pricing | ${siteConfig.title}`,
        description: 'The meta title of the pricing page',
      })}
      description={translate({
        id: 'page.pricing.meta.description',
        message: 'Check Ydesign pricing and plan options.',
        description: 'The meta description of the pricing page',
      })}
    >
      <main className="container margin-vert--xl">
        <h1>
          <Translate id="page.pricing.heading" description="The heading of the pricing page">
            Pricing
          </Translate>
        </h1>
      </main>
    </Layout>
  );
}
