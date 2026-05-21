import Translate, { translate } from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import useBaseUrl from '@docusaurus/useBaseUrl';
import clsx from 'clsx';

import styles from './pricing.module.css';

/** 绿色对勾图标 */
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
  >
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>
);

/** "问题反馈" pill 里的 ? 图标 */
const HelpIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10"></circle>
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
    <line x1="12" y1="17" x2="12.01" y2="17"></line>
  </svg>
);

/** 单个套餐卡片 */
function PlanCard({ plan, onBuy }) {
  const { featured, earlyBird, name, meta, desc, priceStrike, priceNow, priceCustom, buttonLabel, buttonOutline, features } = plan;

  return (
    <div className={clsx(styles.card, featured && styles.cardFeatured)}>
      {featured && (
        <span className={styles.featuredBadge}>
          <Translate id="pricing.badge.recommend">推荐</Translate>
        </span>
      )}
      {earlyBird && (
        <span className={styles.earlyBirdBadge}>
          <Translate id="pricing.badge.earlyBird">早鸟优惠</Translate>
        </span>
      )}

      <h3 className={styles.planName}>{name}</h3>
      <div className={styles.planMeta}>{meta}</div>
      <p className={styles.planDesc}>{desc}</p>

      <div className={styles.priceRow}>
        {priceCustom ? (
          <span className={styles.priceCustom}>{priceCustom}</span>
        ) : (
          <>
            {priceStrike && <span className={styles.priceStrike}>{priceStrike}</span>}
            <span className={styles.priceNow}>{priceNow}</span>
          </>
        )}
      </div>

      <button type="button" className={clsx(styles.buyButton, buttonOutline && styles.buyButtonOutline)} onClick={onBuy}>
        {buttonLabel}
      </button>

      <ul className={styles.features}>
        {features.map((feat, idx) => (
          <li key={idx} className={styles.featureItem}>
            <CheckIcon />
            <span>{feat}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Pricing() {
  const { siteConfig } = useDocusaurusContext();

  const plans = [
    {
      featured: false,
      earlyBird: true,
      name: <Translate id="pricing.basic.name">PRO 基础版</Translate>,
      meta: <Translate id="pricing.basic.meta">（独立开发者首选）</Translate>,
      desc: <Translate id="pricing.basic.desc">基础级在线设计器模块，适合独立开发者和小型项目</Translate>,
      priceStrike: <Translate id="pricing.basic.strike">¥ 1980</Translate>,
      priceNow: <Translate id="pricing.basic.now">¥ 299</Translate>,
      buttonLabel: <Translate id="pricing.common.buyNow">立即购买</Translate>,
      features: [
        <Translate id="pricing.basic.f1">永久授权</Translate>,
        <Translate id="pricing.basic.f2">PC 端编辑器</Translate>,
        <Translate id="pricing.basic.f3">移动端编辑器</Translate>,
        <Translate id="pricing.basic.f4">后台管理</Translate>,
        <Translate id="pricing.basic.f5">服务端代码</Translate>,
        <Translate id="pricing.basic.f6">提供源码</Translate>,
      ],
    },
    {
      featured: true,
      earlyBird: true,
      name: <Translate id="pricing.pro.name">PRO 完整版</Translate>,
      meta: <Translate id="pricing.pro.meta">（团队 / 工作室推荐）</Translate>,
      desc: <Translate id="pricing.pro.desc">专业级在线设计解决方案，快速部署，持续更新</Translate>,
      priceStrike: <Translate id="pricing.pro.strike">¥ 4980</Translate>,
      priceNow: <Translate id="pricing.pro.now">¥ 999</Translate>,
      buttonLabel: <Translate id="pricing.common.buyNow">立即购买</Translate>,
      features: [
        <Translate id="pricing.pro.f1">永久授权</Translate>,
        <Translate id="pricing.pro.f2">PC 端编辑器</Translate>,
        <Translate id="pricing.pro.f3">移动端编辑器</Translate>,
        <Translate id="pricing.pro.f4">后台管理</Translate>,
        <Translate id="pricing.pro.f5">服务端代码</Translate>,
        <Translate id="pricing.pro.f6">提供源码</Translate>,
        <Translate id="pricing.pro.f7">文件解析（PSD、PDF、AI、PPTX）</Translate>,
        <Translate id="pricing.pro.f8">文件生成（PSD、PDF、GIF、SVG、MP4）</Translate>,
        <Translate id="pricing.pro.f9">提供技术支持</Translate>,
        <Translate id="pricing.pro.f10">提供升级服务</Translate>,
      ],
    },
    {
      featured: false,
      name: <Translate id="pricing.enterprise.name">PRO 企业源码定制</Translate>,
      meta: <Translate id="pricing.enterprise.meta">（行内经验丰富）</Translate>,
      desc: <Translate id="pricing.enterprise.desc">适合企业的在线设计解决方案，服务定制化开发需求</Translate>,
      priceCustom: <Translate id="pricing.enterprise.custom">定制方案</Translate>,
      buttonLabel: <Translate id="pricing.enterprise.button">咨询定制方案</Translate>,
      buttonOutline: true,
      features: [
        <Translate id="pricing.enterprise.f1">为新老企业提供一站式设计平台</Translate>,
        <Translate id="pricing.enterprise.f2">满足企业更多个性化需求</Translate>,
        <Translate id="pricing.enterprise.f3">十年经验团队提供技术支持</Translate>,
        <Translate id="pricing.enterprise.f4">提供项目实施方案</Translate>,
      ],
    },
  ];

  const contactMailto =
    'mailto:contact@ydesign.com?subject=Ydesign%20%E4%BA%A7%E5%93%81%E8%AF%A2%E4%BB%B7&body=%E6%82%A8%E5%A5%BD%EF%BC%8C%E6%88%91%E5%AF%B9%20Ydesign%20%E7%9A%84%E4%BB%A5%E4%B8%8B%E6%96%B9%E6%A1%88%E6%84%9F%E5%85%B4%E8%B6%A3%EF%BC%9A';

  const handleBuy = planKey => () => {
    if (typeof window !== 'undefined' && window.plausible) {
      window.plausible(`pricing-${planKey}`);
    }
    window.location.href = contactMailto;
  };

  return (
    <Layout
      title={translate({
        id: 'page.pricing.meta.title',
        message: `产品价格 | ${siteConfig.title}`,
        description: 'The meta title of the pricing page',
      })}
      description={translate({
        id: 'page.pricing.meta.description',
        message: '查看 Ydesign 的产品价格方案与授权选项。',
        description: 'The meta description of the pricing page',
      })}
    >
      <main className={styles.pricingRoot}>
        {/* 顶部标题区 */}
        <div className={styles.header}>
          <div className={styles.kicker}>PRICING</div>
          <h1 className={styles.title}>
            <Translate id="page.pricing.heading" description="The heading of the pricing page">
              产品价格
            </Translate>
          </h1>
          <p className={styles.subtitle}>
            <Translate id="page.pricing.subtitle">根据服务、功能和部署方式的不同，价格会有所差异</Translate>
          </p>
          <a className={styles.feedbackPill} href={contactMailto}>
            <HelpIcon />
            <Translate id="page.pricing.feedback">问题反馈</Translate>
          </a>
        </div>

        {/* 卡片栅格 */}
        <div className={styles.grid}>
          {plans.map((plan, idx) => (
            <PlanCard key={idx} plan={plan} onBuy={handleBuy(['basic', 'pro', 'enterprise'][idx])} />
          ))}
        </div>

        {/* 底部 CTA */}
        <section className={styles.bottomCta}>
          <div className={styles.bottomCtaTitle}>
            <Translate id="page.pricing.cta.title">没有找到合适的方案？</Translate>
          </div>
          <div className={styles.bottomCtaText}>
            <Translate id="page.pricing.cta.text">告诉我们你的业务场景，我们会为你量身打造最合适的方案。</Translate>
          </div>
          <a className={styles.buyButton} href={contactMailto} style={{ display: 'inline-block', width: 'auto', padding: '10px 32px' }}>
            <Translate id="page.pricing.cta.button">联系我们</Translate>
          </a>
        </section>
      </main>
    </Layout>
  );
}
