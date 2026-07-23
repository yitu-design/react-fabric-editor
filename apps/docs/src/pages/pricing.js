import Translate, { translate } from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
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
function PlanCard({ plan, onAction }) {
  const {
    featured,
    badge,
    name,
    meta,
    desc,
    priceNow,
    priceNote,
    priceCustom,
    buttonLabel,
    buttonOutline,
    buttonHref,
    features,
  } = plan;

  const buttonClass = clsx(styles.buyButton, buttonOutline && styles.buyButtonOutline);

  return (
    <div className={clsx(styles.card, featured && styles.cardFeatured)}>
      {featured && (
        <span className={styles.featuredBadge}>
          <Translate id="pricing.badge.recommend">推荐</Translate>
        </span>
      )}
      {badge && <span className={styles.tierBadge}>{badge}</span>}

      <h3 className={styles.planName}>{name}</h3>
      <div className={styles.planMeta}>{meta}</div>
      <p className={styles.planDesc}>{desc}</p>

      <div className={styles.priceRow}>
        {priceCustom ? (
          <span className={styles.priceCustom}>{priceCustom}</span>
        ) : (
          <>
            <span className={styles.priceNow}>{priceNow}</span>
            {priceNote && <span className={styles.priceNote}>{priceNote}</span>}
          </>
        )}
      </div>

      {buttonHref ? (
        <a className={buttonClass} href={buttonHref} target={buttonHref.startsWith('http') ? '_blank' : undefined} rel="noreferrer" onClick={onAction}>
          {buttonLabel}
        </a>
      ) : (
        <button type="button" className={buttonClass} onClick={onAction}>
          {buttonLabel}
        </button>
      )}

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

const CONTACT_MAIL =
  'mailto:contact@ydesign.com?subject=Ydesign%20%E4%BA%A7%E5%93%81%E8%AF%A2%E4%BB%B7&body=%E6%82%A8%E5%A5%BD%EF%BC%8C%E6%88%91%E5%AF%B9%20Ydesign%20%E7%9A%84%E4%BB%A5%E4%B8%8B%E6%96%B9%E6%A1%88%E6%84%9F%E5%85%B4%E8%B6%A3%EF%BC%9A';

export default function Pricing() {
  const { siteConfig } = useDocusaurusContext();

  const plans = [
    {
      id: 'community',
      featured: false,
      badge: <Translate id="pricing.community.badge">开源</Translate>,
      name: <Translate id="pricing.community.name">Community</Translate>,
      meta: <Translate id="pricing.community.meta">通用画布 SDK</Translate>,
      desc: (
        <Translate id="pricing.community.desc">
          免费开源的画布编辑器核心：Fabric 之上的业务封装 + 可组装 UI，适配任意场景。
        </Translate>
      ),
      priceNow: <Translate id="pricing.community.price">¥ 0</Translate>,
      priceNote: <Translate id="pricing.community.priceNote">永久免费</Translate>,
      buttonLabel: <Translate id="pricing.community.button">查看开源仓库</Translate>,
      buttonOutline: true,
      buttonHref: 'https://github.com/liaojunhao/react-fabric-editor',
      features: [
        <Translate id="pricing.community.f1">`@ydesign/core` 画布引擎（开源）</Translate>,
        <Translate id="pricing.community.f2">`@ydesign/react-editor` 可组装 UI / Section</Translate>,
        <Translate id="pricing.community.f3">标尺、参考线、基础裁剪等样板能力</Translate>,
        <Translate id="pricing.community.f4">文档、Demo、脚手架</Translate>,
        <Translate id="pricing.community.f5">自备模型 Key 时可自行接入 AI</Translate>,
      ],
    },
    {
      id: 'plugins',
      featured: true,
      badge: <Translate id="pricing.plugins.badge">插件源码</Translate>,
      name: <Translate id="pricing.plugins.name">Plugins</Translate>,
      meta: <Translate id="pricing.plugins.meta">高级能力按需授权</Translate>,
      desc: (
        <Translate id="pricing.plugins.desc">
          Fabric 未提供、封装成本高的能力，以插件形式单独授权源码——不绑死通用核心。
        </Translate>
      ),
      priceCustom: <Translate id="pricing.plugins.price">即将开放</Translate>,
      buttonLabel: <Translate id="pricing.plugins.button">咨询插件授权</Translate>,
      features: [
        <Translate id="pricing.plugins.f1">剪切蒙版画布内编辑</Translate>,
        <Translate id="pricing.plugins.f2">PSD / AI / PPT 等格式导入导出</Translate>,
        <Translate id="pricing.plugins.f3">批量套版 / Excel 出图编排</Translate>,
        <Translate id="pricing.plugins.f4">CMYK / 印刷链路等垂直能力</Translate>,
        <Translate id="pricing.plugins.f5">按插件或能力包授权（含源码）</Translate>,
      ],
    },
    {
      id: 'cloud',
      featured: false,
      badge: <Translate id="pricing.cloud.badge">按量</Translate>,
      name: <Translate id="pricing.cloud.name">Cloud & AI</Translate>,
      meta: <Translate id="pricing.cloud.meta">有成本的能力单独计费</Translate>,
      desc: (
        <Translate id="pricing.cloud.desc">
          云渲染与 AI 图像处理有真实算力成本，不打包进永久源码授权；可托管额度或自备后端。
        </Translate>
      ),
      priceCustom: <Translate id="pricing.cloud.price">按量计费</Translate>,
      buttonLabel: <Translate id="pricing.cloud.button">开通云 / AI</Translate>,
      features: [
        <Translate id="pricing.cloud.f1">`@ydesign/node` 云渲染 / 高清出图</Translate>,
        <Translate id="pricing.cloud.f2">AI 抠图、消除、扩图、背景生成</Translate>,
        <Translate id="pricing.cloud.f3">按次 / 月额度计费</Translate>,
        <Translate id="pricing.cloud.f4">支持自备推理 endpoint（BYO）</Translate>,
        <Translate id="pricing.cloud.f5">与开源 SDK 同一套设计 JSON</Translate>,
      ],
    },
    {
      id: 'enterprise',
      featured: false,
      badge: <Translate id="pricing.enterprise.badge">企业</Translate>,
      name: <Translate id="pricing.enterprise.name">Enterprise</Translate>,
      meta: <Translate id="pricing.enterprise.meta">定制 · 私有化 · 商用授权</Translate>,
      desc: (
        <Translate id="pricing.enterprise.desc">
          需要接自家业务、内网部署或正式商用授权时，按项目交付——不做「全仓库永久卖断」的低价一锅端。
        </Translate>
      ),
      priceCustom: <Translate id="pricing.enterprise.price">定制方案</Translate>,
      buttonLabel: <Translate id="pricing.enterprise.button">咨询企业方案</Translate>,
      buttonOutline: true,
      features: [
        <Translate id="pricing.enterprise.f1">定制化开发（行业面板 / 工作流）</Translate>,
        <Translate id="pricing.enterprise.f2">私有化部署（含云渲染内网）</Translate>,
        <Translate id="pricing.enterprise.f3">商用授权与优先支持</Translate>,
        <Translate id="pricing.enterprise.f4">可选插件源码与实施方案</Translate>,
        <Translate id="pricing.enterprise.f5">SLA 与驻场支持（按需）</Translate>,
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
        message: `产品价格 | ${siteConfig.title}`,
        description: 'The meta title of the pricing page',
      })}
      description={translate({
        id: 'page.pricing.meta.description',
        message: 'Ydesign：开源画布 SDK、插件源码授权、云渲染 / AI 按量，以及企业定制与私有化。',
        description: 'The meta description of the pricing page',
      })}
    >
      <main className={styles.pricingRoot}>
        <div className={styles.header}>
          <div className={styles.kicker}>PRICING</div>
          <h1 className={styles.title}>
            <Translate id="page.pricing.heading" description="The heading of the pricing page">
              产品价格
            </Translate>
          </h1>
          <p className={styles.subtitle}>
            <Translate id="page.pricing.subtitle">
              开源通用画布免费；复杂能力插件化卖源码；AI 与云渲染按量；企业做定制与私有化。
            </Translate>
          </p>
          <a className={styles.feedbackPill} href={CONTACT_MAIL}>
            <HelpIcon />
            <Translate id="page.pricing.feedback">问题反馈</Translate>
          </a>
        </div>

        <div className={styles.modelNote}>
          <p>
            <Translate id="page.pricing.modelNote">
              核心原则：Community 把「能搭起编辑器」的通用能力开源；已开源的 Handler（如标尺 / 参考线 /
              基础裁剪）作为样板留在开源层。新的差异化能力走 Plugins；有算力成本的走 Cloud & AI；落地业务走
              Enterprise。
            </Translate>
          </p>
          <p className={styles.modelNoteLinks}>
            <Link to="/docs/getting-started">
              <Translate id="page.pricing.link.docs">快速开始</Translate>
            </Link>
            <span aria-hidden="true"> · </span>
            <Link to="/roadmap">
              <Translate id="page.pricing.link.roadmap">路线图</Translate>
            </Link>
            <span aria-hidden="true"> · </span>
            <Link to="/docs/cloud-render">
              <Translate id="page.pricing.link.cloud">云渲染</Translate>
            </Link>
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

        <section className={styles.bottomCta}>
          <div className={styles.bottomCtaTitle}>
            <Translate id="page.pricing.cta.title">不确定该选哪一层？</Translate>
          </div>
          <div className={styles.bottomCtaText}>
            <Translate id="page.pricing.cta.text">
              告诉我们场景（自研产品嵌画布 / 需要某插件源码 / 批量出图 / 私有化），我们帮你对到对应层级。
            </Translate>
          </div>
          <a
            className={styles.buyButton}
            href={CONTACT_MAIL}
            style={{ display: 'inline-block', width: 'auto', padding: '10px 32px' }}
            onClick={track('cta')}
          >
            <Translate id="page.pricing.cta.button">联系我们</Translate>
          </a>
        </section>
      </main>
    </Layout>
  );
}
