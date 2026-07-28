import Translate, { translate } from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import clsx from 'clsx';

import styles from './pricing.module.css';

const CheckIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const CrossIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

function PlanCard({ plan, onAction }) {
  const {
    featured,
    name,
    audience,
    price,
    priceHint,
    buttonLabel,
    buttonOutline,
    buttonHref,
    features,
    footnote,
  } = plan;

  const buttonClass = clsx(styles.buyButton, buttonOutline && styles.buyButtonOutline);

  return (
    <div className={clsx(styles.card, featured && styles.cardFeatured)}>
      {featured && (
        <span className={styles.featuredBadge}>
          <Translate id="pricing.badge.recommend">推荐</Translate>
        </span>
      )}

      <h3 className={styles.planName}>{name}</h3>
      <p className={styles.planMeta}>{audience}</p>

      <div className={styles.priceRow}>
        <span className={styles.priceNow}>{price}</span>
        {priceHint && <span className={styles.priceNote}>{priceHint}</span>}
      </div>

      {buttonHref ? (
        <a
          className={buttonClass}
          href={buttonHref}
          target={buttonHref.startsWith('http') ? '_blank' : undefined}
          rel="noreferrer"
          onClick={onAction}
        >
          {buttonLabel}
        </a>
      ) : (
        <button type="button" className={buttonClass} onClick={onAction}>
          {buttonLabel}
        </button>
      )}

      <ul className={styles.features}>
        {features.map((feat, idx) => {
          const included = feat.included !== false;
          return (
            <li
              key={idx}
              className={clsx(styles.featureItem, !included && styles.featureExcluded)}
            >
              {included ? <CheckIcon /> : <CrossIcon />}
              <span>{feat.label}</span>
            </li>
          );
        })}
      </ul>

      {footnote && <p className={styles.planFootnote}>{footnote}</p>}
    </div>
  );
}

const CONTACT_MAIL =
  'mailto:contact@ydesign.com?subject=Ydesign%20Pricing&body=Hi%2C%20I%27m%20interested%20in%20Ydesign%3A%20';

export default function Pricing() {
  const { siteConfig } = useDocusaurusContext();

  const plans = [
    {
      id: 'community',
      featured: false,
      name: <Translate id="pricing.community.name">Community</Translate>,
      audience: (
        <Translate id="pricing.community.audience">开源 SDK · 嵌入业务产品</Translate>
      ),
      price: <Translate id="pricing.community.price">¥ 0</Translate>,
      priceHint: <Translate id="pricing.community.priceHint">永久免费</Translate>,
      buttonLabel: <Translate id="pricing.community.button">GitHub</Translate>,
      buttonOutline: true,
      buttonHref: 'https://github.com/liaojunhao/react-fabric-editor',
      features: [
        { label: <Translate id="pricing.community.f1">画布引擎 + 可组装 UI</Translate> },
        { label: <Translate id="pricing.community.f2">标尺 / 参考线 / 多页 / 尺寸等</Translate> },
        { label: <Translate id="pricing.community.f3">文档、Demo、脚手架</Translate> },
        { label: <Translate id="pricing.community.f4">社区支持（尽力而为）</Translate> },
        {
          label: <Translate id="pricing.community.f5">服务端大图导出 / 托管 AI</Translate>,
          included: false,
        },
        {
          label: <Translate id="pricing.community.f6">商用 SLA / 源码模块授权</Translate>,
          included: false,
        },
      ],
    },
    {
      id: 'cloud',
      featured: true,
      name: <Translate id="pricing.cloud.name">Cloud & AI</Translate>,
      audience: (
        <Translate id="pricing.cloud.audience">大图导出与 AI · 按用量计费</Translate>
      ),
      price: <Translate id="pricing.cloud.price">按量</Translate>,
      priceHint: <Translate id="pricing.cloud.priceHint">含免费试用额度</Translate>,
      buttonLabel: <Translate id="pricing.cloud.button">开通</Translate>,
      features: [
        { label: <Translate id="pricing.cloud.f1">服务端渲染 / 高清出图</Translate> },
        { label: <Translate id="pricing.cloud.f2">突破浏览器画布尺寸限制</Translate> },
        { label: <Translate id="pricing.cloud.f3">AI 抠图、消除、扩图等</Translate> },
        { label: <Translate id="pricing.cloud.f4">与开源 SDK 同一套设计 JSON</Translate> },
        { label: <Translate id="pricing.cloud.f5">支持自备推理 endpoint（BYO）</Translate> },
        {
          label: <Translate id="pricing.cloud.f6">私有化部署 / 定制合同</Translate>,
          included: false,
        },
      ],
      footnote: (
        <Translate id="pricing.cloud.footnote">具体价目开通后可见 · 也可联系报价</Translate>
      ),
    },
    {
      id: 'plugins',
      featured: false,
      name: <Translate id="pricing.plugins.name">Plugins</Translate>,
      audience: (
        <Translate id="pricing.plugins.audience">进阶模块 · 含源码授权</Translate>
      ),
      price: <Translate id="pricing.plugins.price">按模块</Translate>,
      priceHint: <Translate id="pricing.plugins.priceHint">即将开放</Translate>,
      buttonLabel: <Translate id="pricing.plugins.button">咨询</Translate>,
      features: [
        { label: <Translate id="pricing.plugins.f1">格式导入导出（PSD / PPT 等）</Translate> },
        { label: <Translate id="pricing.plugins.f2">批量套版 / 印刷链路等</Translate> },
        { label: <Translate id="pricing.plugins.f3">其它进阶画布模块（按需）</Translate> },
        { label: <Translate id="pricing.plugins.f4">模块源码 + 升级窗口</Translate> },
        {
          label: <Translate id="pricing.plugins.f5">托管云算力额度</Translate>,
          included: false,
        },
        {
          label: <Translate id="pricing.plugins.f6">全仓库永久卖断</Translate>,
          included: false,
        },
      ],
    },
    {
      id: 'enterprise',
      featured: false,
      name: <Translate id="pricing.enterprise.name">Enterprise</Translate>,
      audience: (
        <Translate id="pricing.enterprise.audience">定制合同 · SLA · 私有化</Translate>
      ),
      price: <Translate id="pricing.enterprise.price">定制</Translate>,
      buttonLabel: <Translate id="pricing.enterprise.button">联系我们</Translate>,
      buttonOutline: true,
      features: [
        { label: <Translate id="pricing.enterprise.f1">定制开发与行业工作流</Translate> },
        { label: <Translate id="pricing.enterprise.f2">私有化部署（含云渲染）</Translate> },
        { label: <Translate id="pricing.enterprise.f3">商用授权、SLA、专属支持</Translate> },
        { label: <Translate id="pricing.enterprise.f4">可选模块源码打包</Translate> },
        { label: <Translate id="pricing.enterprise.f5">安全 / 合规对齐（按需）</Translate> },
        { label: <Translate id="pricing.enterprise.f6">版本锁定与采购流程支持</Translate> },
      ],
    },
  ];

  const track = planId => () => {
    if (typeof window !== 'undefined' && window.plausible) {
      window.plausible(`pricing-${planId}`);
    }
  };

  const handleContact = planId => () => {
    track(planId)();
    window.location.href = CONTACT_MAIL;
  };

  return (
    <Layout
      title={translate({
        id: 'page.pricing.meta.title',
        message: `定价 | ${siteConfig.title}`,
        description: 'The meta title of the pricing page',
      })}
      description={translate({
        id: 'page.pricing.meta.description',
        message: 'Ydesign 定价：开源 SDK、Cloud & AI 按量、插件模块源码、企业定制。',
        description: 'The meta description of the pricing page',
      })}
    >
      <main className={styles.pricingRoot}>
        <div className={styles.header}>
          <div className={styles.kicker}>PRICING</div>
          <h1 className={styles.title}>
            <Translate id="page.pricing.heading" description="The heading of the pricing page">
              定价
            </Translate>
          </h1>
          <p className={styles.subtitle}>
            <Translate id="page.pricing.subtitle">
              嵌入式设计编辑器 SDK。开源免费起步；云与 AI 按量；进阶模块与企业按需。
            </Translate>
          </p>
          <p className={styles.headerLinks}>
            <Link to="/docs/getting-started">
              <Translate id="page.pricing.link.docs">文档</Translate>
            </Link>
            <span aria-hidden="true"> · </span>
            <Link to="/docs/export-import/cloud-render-api">
              <Translate id="page.pricing.link.cloud">云渲染</Translate>
            </Link>
            <span aria-hidden="true"> · </span>
            <a href={CONTACT_MAIL}>
              <Translate id="page.pricing.feedback">联系</Translate>
            </a>
          </p>
        </div>

        <div className={styles.grid}>
          {plans.map(plan => (
            <PlanCard
              key={plan.id}
              plan={plan}
              onAction={plan.buttonHref ? track(plan.id) : handleContact(plan.id)}
            />
          ))}
        </div>
      </main>
    </Layout>
  );
}
