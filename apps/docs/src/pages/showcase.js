import Translate, { translate } from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import clsx from 'clsx';

import styles from './showcase.module.css';

/* ================= icons ================= */

const ExternalLink = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10" y1="14" x2="21" y2="3" />
  </svg>
);

const Rocket = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"></path>
    <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"></path>
    <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"></path>
    <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"></path>
  </svg>
);

/* ================= data ================= */

/**
 * 场景卡片数据
 *
 * 说明：Ydesign 目前还处于公开预览期，我们尚未收集真实的商业案例。
 * 下面列出的是「Ydesign 典型适用场景」，以及每个场景下 Ydesign 能替你解决哪些技术难题。
 * 真实的用户案例会随着 1.0 发布后逐步补充到这里。
 */

const CATEGORIES = [
  { id: 'all', title: '全部' },
  { id: 'social', title: '社交媒体' },
  { id: 'ecom', title: '电商与商品定制' },
  { id: 'print', title: '印刷与物料生产' },
  { id: 'business', title: '企业工具' },
  { id: 'ai', title: 'AI 与自动化' },
];

const SHOWCASE = [
  {
    id: 'social-poster',
    category: 'social',
    emoji: '🎨',
    title: '社交媒体海报工具',
    scenario: '用户在一张海报模板上快速替换文字 / 配色 / 头图，一键导出多种尺寸。',
    pain: [
      'Canva 类 SaaS 月费高、图片要托管在对方服务器，隐私顾虑',
      '自研画布编辑器坑太多（撤销/重做、字体加载、导出精度）',
      '需要按不同平台批量生成多套尺寸',
    ],
    howYdesignHelps: [
      '✨ 开箱即用的完整 UI，1 小时就能起步',
      '☁️ 云渲染 API 支持批量导出，一次请求生成多张',
      '🎯 素材 / 字体 / 模板接口可完全接到自家后端',
    ],
    links: [
      { label: '完整编辑器示例', to: '/docs/demos/demo-full-editor' },
      { label: '云渲染 API', to: '/docs/export-import/cloud-render-api' },
    ],
  },
  {
    id: 'tshirt',
    category: 'ecom',
    emoji: '👕',
    title: 'T 恤 / 手机壳自助定制',
    scenario: '电商详情页内置"自己设计"按钮，用户点击后在画布区域排版文字或上传图片，下单时生成可印刷的高清 PNG。',
    pain: ['WebView 内表现要稳定（移动端手势）', '导出需要透明背景 + 300dpi 印刷级分辨率', '要能和订单系统联动，设计稿可存可复现'],
    howYdesignHelps: [
      '📱 内置移动端断点，手势适配不用你写',
      '🖨️ 透明背景 + 4× multiplier 导出直通印刷厂',
      '💾 store.toJSON() 一键保存设计稿，下次打开不变形',
    ],
    links: [
      { label: 'T 恤设计器示例', to: '/docs/demos/demo-simple-t-shirt' },
      { label: 'Ydesign Button 弹窗集成', to: '/docs/integrations/button' },
    ],
  },
  {
    id: 'book-cover',
    category: 'print',
    emoji: '📚',
    title: '书籍 / 唱片封面在线设计',
    scenario: '出版 / 独立创作者在浏览器里完成书封平面设计，左边编辑右边 3D 书本样机实时预览，满意了直接下单印刷。',
    pain: ['平面设计稿要"所见即所得"到 3D 样机', '印刷物料的出血位、CMYK、DPI 容易算错', '字体差异导致实际印刷和屏幕预览不一致'],
    howYdesignHelps: [
      '👁️ reaction + multiplier: 0.3 做实时预览，不卡顿',
      '📏 内置出血位 + 单位换算（mm / in / pt / px）',
      '🔤 字体一致性指南 + 服务端归一化建议',
    ],
    links: [
      { label: '书封编辑器示例', to: '/docs/demos/demo-book-cover-editor' },
      { label: '字体一致性', to: '/docs/misc/fonts-consistency' },
    ],
  },
  {
    id: 'id-photo',
    category: 'ai',
    emoji: '🪪',
    title: '证件照 / 智能抠图应用',
    scenario: '用户上传生活照，选择"一寸 / 二寸 / 护照尺寸"后 AI 自动抠背景 + 补底色 + 裁切到规定尺寸，直接下载打印。',
    pain: ['AI 模型抠图结果需要人工微调', '不同国家的证件尺寸规范差异很大', '导出要自带打印参考线 / 拼版'],
    howYdesignHelps: ['🎯 AI 消除笔（涂抹 / 框选 / 圈选）修正抠图边缘', '📐 内置证件照面板，一键切换常用规格', '🖨️ 云渲染 API 支持拼版导出'],
    links: [{ label: '内置证件照面板', to: '/docs/side-panel/builtin-sections' }],
  },
  {
    id: 'enterprise-poster',
    category: 'business',
    emoji: '🏢',
    title: '企业内部营销物料平台',
    scenario:
      '品牌 / 市场 / HR 上百号人每天都要出各类营销图，但设计师只有三个。搭一个内部工具：模板由设计师预制，业务方只负责替换标题 / 日期 / 头像，自助导出。',
    pain: ['设计师做 10 张模板，业务方做 1000 张物料', '要锁定品牌元素（颜色、字体、Logo 不能被误改）', '需要和内部素材库 / SSO / 权限系统打通'],
    howYdesignHelps: [
      '🔒 元素锁定能力（LockHandler），关键设计保护',
      '🧩 侧边面板 / 工具栏完全可替换为内部业务组件',
      '🔌 setBaseURL / setAPI 一键接入自家后端',
    ],
    links: [
      { label: '定制化', to: '/docs/customizations' },
      { label: 'setAPI 后端接入', to: '/docs/config' },
    ],
  },
  {
    id: 'ai-batch',
    category: 'ai',
    emoji: '🤖',
    title: 'AI 批量素材生成',
    scenario: '电商平台的商品图运营人员，用表格填好 SKU 名 + 卖点文案，提交后系统自动套模板生成几千张差异化商品图，批量上架。',
    pain: ['人工 1 天只能做 50 张，总量上不去', '需要在服务端生成图片，而不是让运营"一张一张导"', '图片里要用到自定义品牌字体'],
    howYdesignHelps: [
      '☁️ 云渲染 API 的 /api/render/image 原生支持批量',
      '🔤 请求体 fonts 数组按 URL 声明字体',
      '⚡ 单次最多 8× multiplier，印刷 / 电商都够',
    ],
    links: [{ label: '云渲染 API', to: '/docs/export-import/cloud-render-api' }],
  },
  {
    id: 'marketing-landing',
    category: 'social',
    emoji: '📱',
    title: '活动 / 营销落地页海报生成',
    scenario: '运营同学上活动页时会顺手生成一张分享图，走 Ydesign Button iframe 模式，H5 页面一行 script 接入，无需后端改造。',
    pain: ['H5 活动页技术栈五花八门，想接入编辑器但不想重构', '活动结束就下线，集成成本要压到最低', '只需要"做一张图 + 保存就行"，不要完整编辑器 UI'],
    howYdesignHelps: ['🚀 Ydesign Button —— 一行 <script> 弹窗集成', '🧩 sections 参数按需裁剪面板', '💨 用户点"完成"后通过 onPublish 回调拿到图片'],
    links: [{ label: 'Ydesign Button 集成', to: '/docs/integrations/button' }],
  },
  {
    id: 'packaging',
    category: 'print',
    emoji: '📦',
    title: '包装 / 标签设计',
    scenario: '白牌商家把商品运营 SOP 做到极致：选盒型 → 选底纹 → 拖 Logo → 拖条码/二维码 → 下单印刷，工厂按 JSON 出物料。',
    pain: ['条码 / 二维码需要可编辑 + 实时重新生成', '物料要多 SKU 批量生成，不能一张一张画', '印刷厂需要 JSON + 高清 PDF 双份'],
    howYdesignHelps: [
      '🔲 条形码 / 二维码示例（svgToURL + custom 字段）',
      '📦 sceneHandler.importFromJSON 批量加载 JSON 模板',
      '🖨️ 云渲染 API 生成印刷级高清图',
    ],
    links: [
      { label: '二维码示例', to: '/docs/demos/demo-qr-codes' },
      { label: '条形码示例', to: '/docs/demos/demo-bar-codes' },
    ],
  },
  {
    id: 'contract',
    category: 'business',
    emoji: '✍️',
    title: '合同 / 证明文件签发',
    scenario: '培训机构给学员签发证书、租房平台签发电子合同：模板固定，批量生成个性化 PDF，用户还能在线签名。',
    pain: ['模板里要动态替换姓名 / 日期 / 证件号', '要支持手写签名，导出 PDF 留存', '生成后的文件要防篡改'],
    howYdesignHelps: [
      '🖊️ 手写签名示例（react-signature-canvas 集成）',
      '📄 A4 尺寸 + 单位换算直通 PDF 印制',
      '☁️ 云渲染服务端批量生成，不依赖客户端',
    ],
    links: [{ label: '手写签名示例', to: '/docs/demos/demo-signature' }],
  },
  {
    id: 'pptx-editor',
    category: 'business',
    emoji: '📊',
    title: '在线演示稿（PPTX）编辑',
    scenario: '企业内训 / 教育平台 / 销售工具的"网页版 PowerPoint"：浏览器里导入 .pptx → 按页编辑 → 导出回 .pptx 或直接放映，不依赖 Office。',
    pain: ['原生 PPT 客户端重、装机成本高、跨平台不一致', '多人协作时，PPTX 文件在企业微盘里互相覆盖', '出差 / 移动端要改一页 PPT 时找不到电脑'],
    howYdesignHelps: [
      '📚 多页场景（SceneHandler）天然适配幻灯片模型',
      '🔌 PPTX 解析 / 导出通过扩展 Handler 接入',
      '📱 内置移动端断点，手机也能改 PPT',
    ],
    links: [
      { label: '多页场景', to: '/docs/store-api/scenes' },
      { label: '路线图中的 PPTX 条目', to: 'https://yitu.featurebase.app/roadmap' },
    ],
  },
];

/* ================= sub components ================= */

function Pill({ active, onClick, children, count }) {
  return (
    <button type="button" onClick={onClick} className={clsx(styles.pill, active && styles.pillActive)}>
      {children}
      {typeof count === 'number' && <span className={styles.pillCount}>{count}</span>}
    </button>
  );
}

function Card({ item }) {
  return (
    <article className={styles.card}>
      <div className={styles.cardHead}>
        <div className={styles.cardEmoji}>{item.emoji}</div>
        <h3 className={styles.cardTitle}>
          {translate({ id: `page.showcase.item.${item.id}.title`, message: item.title })}
        </h3>
      </div>

      <div className={styles.cardSection}>
        <div className={styles.cardLabel}>
          {translate({ id: 'page.showcase.label.scenario', message: '📖 场景' })}
        </div>
        <p className={styles.cardScenario}>
          {translate({ id: `page.showcase.item.${item.id}.scenario`, message: item.scenario })}
        </p>
      </div>

      <div className={styles.cardSection}>
        <div className={styles.cardLabel}>
          {translate({ id: 'page.showcase.label.pain', message: '😣 痛点' })}
        </div>
        <ul className={styles.cardList}>
          {item.pain.map((p, i) => (
            <li key={i}>
              {translate({ id: `page.showcase.item.${item.id}.pain.${i}`, message: p })}
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.cardSection}>
        <div className={styles.cardLabel}>
          {translate({ id: 'page.showcase.label.helps', message: '✨ Ydesign 如何解决' })}
        </div>
        <ul className={clsx(styles.cardList, styles.cardListPositive)}>
          {item.howYdesignHelps.map((h, i) => (
            <li key={i}>
              {translate({ id: `page.showcase.item.${item.id}.helps.${i}`, message: h })}
            </li>
          ))}
        </ul>
      </div>

      {item.links?.length > 0 && (
        <div className={styles.cardLinks}>
          {item.links.map((link, i) => (
            <Link key={i} className={styles.cardLink} to={link.to}>
              {translate({ id: `page.showcase.item.${item.id}.link.${i}`, message: link.label })}
              <ExternalLink />
            </Link>
          ))}
        </div>
      )}
    </article>
  );
}

/* ================= page ================= */

import { useState, useMemo } from 'react';

export default function Showcase() {
  const { siteConfig } = useDocusaurusContext();
  const [activeCategory, setActiveCategory] = useState('all');

  const filtered = useMemo(() => {
    if (activeCategory === 'all') return SHOWCASE;
    return SHOWCASE.filter(x => x.category === activeCategory);
  }, [activeCategory]);

  const countByCategory = useMemo(() => {
    const map = { all: SHOWCASE.length };
    for (const it of SHOWCASE) map[it.category] = (map[it.category] || 0) + 1;
    return map;
  }, []);

  const submitUrl = 'https://github.com/liaojunhao/react-fabric-editor/discussions/categories/showcase';

  return (
    <Layout
      title={translate({
        id: 'page.showcase.meta.title',
        message: `案例展示 | ${siteConfig.title}`,
        description: 'The meta title of the showcase page',
      })}
      description={translate({
        id: 'page.showcase.meta.description',
        message: '看看开发者可以用 Ydesign 做出哪些设计工具。',
        description: 'The meta description of the showcase page',
      })}
    >
      <main className={styles.root}>
        {/* ===== 顶部标题区 ===== */}
        <header className={styles.header}>
          <div className={styles.kicker}>SHOWCASE</div>
          <h1 className={styles.title}>
            <Translate id="page.showcase.heading">用 Ydesign 能做什么？</Translate>
          </h1>
          <p className={styles.subtitle}>
            <Translate id="page.showcase.subtitle">
              Ydesign 不是一个 SaaS，而是一套帮你构建自家设计编辑器的 SDK。下面列出的是一些典型的应用场景，以及 Ydesign 在其中能替你解决的问题。
            </Translate>
          </p>

          <div className={styles.notice}>
            <Rocket />
            <div>
              <div className={styles.noticeTitle}>
                <Translate id="page.showcase.notice.title">真实案例正在路上</Translate>
              </div>
              <div className={styles.noticeText}>
                <Translate id="page.showcase.notice.text">
                  Ydesign 正处于公开预览期，我们还在收集真实用户案例。如果你已经用 Ydesign 做出了产品，欢迎投稿 ——
                  被采纳后会展示在本页，并附上你的产品链接。
                </Translate>
              </div>
              <a className={styles.noticeCta} href={submitUrl} target="_blank" rel="noreferrer">
                <Translate id="page.showcase.notice.cta">提交我的案例</Translate>
                <ExternalLink />
              </a>
            </div>
          </div>
        </header>

        {/* ===== 分类过滤 ===== */}
        <div className={styles.filters}>
          {CATEGORIES.map(c => (
            <Pill key={c.id} active={activeCategory === c.id} count={countByCategory[c.id] || 0} onClick={() => setActiveCategory(c.id)}>
              {translate({ id: `page.showcase.cat.${c.id}`, message: c.title })}
            </Pill>
          ))}
        </div>

        {/* ===== 卡片栅格 ===== */}
        <div className={styles.grid}>
          {filtered.map(item => (
            <Card key={item.id} item={item} />
          ))}
        </div>

        {/* ===== 底部 CTA ===== */}
        <section className={styles.bottomCta}>
          <h2 className={styles.bottomTitle}>
            <Translate id="page.showcase.bottom.title">有想法？直接动手搭一个</Translate>
          </h2>
          <p className={styles.bottomText}>
            <Translate id="page.showcase.bottom.text">
              所有上面列出的场景，都可以在一天之内搭出第一个可交互版本。从「概览」开始，或者直接翻示例代码。
            </Translate>
          </p>
          <div className={styles.bottomActions}>
            <Link className={styles.ctaPrimary} to="/docs/overview">
              <Translate id="page.showcase.bottom.start">开始阅读概览</Translate>
            </Link>
            <Link className={styles.ctaSecondary} to="/docs/demos/demo-full-editor">
              <Translate id="page.showcase.bottom.demos">查看示例合集</Translate>
            </Link>
          </div>
        </section>
      </main>
    </Layout>
  );
}
