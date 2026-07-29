import { useState, useMemo } from 'react';
import Translate, { translate } from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import clsx from 'clsx';

import styles from './roadmap.module.css';

/* ================= icons ================= */

const ArrowUp = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="12"
    height="12"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="18 15 12 9 6 15"></polyline>
  </svg>
);

const MessageCircle = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="12"
    height="12"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </svg>
);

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

/* ================= data ================= */

/**
 * 四个列状态：
 *  - ideas      征集中（用户提议、团队正在评估）
 *  - planned    计划中（已确认会做，排期中）
 *  - in-progress 开发中（正在写代码）
 *  - shipped    已发布
 */
const COLUMNS = [
  { id: 'ideas', emoji: '💡', titleKey: 'roadmap.col.ideas', title: '征集中' },
  { id: 'planned', emoji: '📋', titleKey: 'roadmap.col.planned', title: '计划中' },
  { id: 'in-progress', emoji: '🚧', titleKey: 'roadmap.col.inProgress', title: '开发中' },
  { id: 'shipped', emoji: '✅', titleKey: 'roadmap.col.shipped', title: '已发布' },
];

/** 可用标签 */
const TAGS = {
  core: { label: 'Core', className: 'tagCore' },
  react: { label: 'React', className: 'tagReact' },
  vue: { label: 'Vue', className: 'tagVue' },
  ai: { label: 'AI', className: 'tagAi' },
  cloud: { label: 'Cloud', className: 'tagCloud' },
  docs: { label: 'Docs', className: 'tagDocs' },
  perf: { label: 'Perf', className: 'tagPerf' },
  mobile: { label: 'Mobile', className: 'tagMobile' },
};

/**
 * 路线图数据。
 * 每一项：
 *   - id:       稳定 id，给投票 / 评论系统用
 *   - status:   对应 COLUMNS 的 id
 *   - title:    标题
 *   - desc:     一句话描述
 *   - tags:     TAGS 的 key 列表
 *   - votes:    静态投票数（真实投票可接入 GitHub Discussions 后动态拉取）
 *   - comments: 评论数
 */
const ITEMS = [
  /* ===== 征集中 ===== */
  {
    id: 'collab',
    status: 'ideas',
    title: '多人协作编辑',
    desc: '实时多人同画布编辑，多光标、权限与冲突合并方案待评估。',
    tags: ['core', 'cloud'],
    votes: 142,
    comments: 41,
  },
  {
    id: 'pptx-editor',
    status: 'ideas',
    title: 'PPTX 演示稿编辑',
    desc: '导入 .pptx、按页编辑、再导出回 .pptx，把 Ydesign 扩展为浏览器里的 PowerPoint。',
    tags: ['core', 'react'],
    votes: 58,
    comments: 12,
  },

  /* ===== 计划中 ===== */
  {
    id: 'context-menu',
    status: 'planned',
    title: '画布右键菜单组件',
    desc: '原生 <ContextMenu />，按元素类型注册菜单项与变换操作。',
    tags: ['react'],
    votes: 64,
    comments: 12,
  },
  {
    id: 'tooltip',
    status: 'planned',
    title: '浮动 Tooltip 工具条',
    desc: '跟随选中元素的悬浮操作条，支持按类型切换内容。',
    tags: ['react'],
    votes: 52,
    comments: 8,
  },
  {
    id: 'vue-package',
    status: 'planned',
    title: '@ydesign/vue 官方包',
    desc: '与 React 版 API 对齐、共享 @ydesign/core 的 Vue 3 UI 层。',
    tags: ['vue'],
    votes: 87,
    comments: 23,
  },
  {
    id: 'mobile',
    status: 'planned',
    title: '移动端兼容',
    desc: '触屏手势、布局与面板适配，让编辑器在手机 / 平板上可用。',
    tags: ['mobile', 'react'],
    votes: 71,
    comments: 15,
  },
  {
    id: 'file-io',
    status: 'planned',
    title: 'PSD / AI / PPT 导入导出',
    desc: '对接常见设计与演示格式，降低从 Photoshop / Illustrator / PowerPoint 迁移成本。',
    tags: ['core'],
    votes: 96,
    comments: 19,
  },
  {
    id: 'cmyk',
    status: 'planned',
    title: 'CMYK 支持',
    desc: '面向印刷场景的色彩模式与导出能力。',
    tags: ['core'],
    votes: 45,
    comments: 9,
  },
  {
    id: 'clip-mask-edit',
    status: 'planned',
    title: '剪切蒙版画布内可编辑',
    desc: '在画布上直接编辑剪切蒙版内容与路径，无需跳出编辑态。',
    tags: ['core', 'react'],
    votes: 53,
    comments: 7,
  },
  {
    id: 'node-layout-enhance',
    status: 'planned',
    title: '@ydesign/node 布局排版增强',
    desc: '在基础云渲染能力之上，为 `@ydesign/node` 增强布局 / 排版处理（版式优化、批量场景更稳的出图效果）。',
    tags: ['cloud', 'core'],
    votes: 68,
    comments: 11,
  },

  /* ===== 开发中 ===== */
  {
    id: 'iframe-embed',
    status: 'in-progress',
    title: 'iframe 接入机制',
    desc: '标准化 iframe 嵌入协议，方便宿主页面安全、可控地接入编辑器。',
    tags: ['react', 'docs'],
    votes: 54,
    comments: 8,
  },
  {
    id: 'cloud-render-npm',
    status: 'in-progress',
    title: '@ydesign/node 基础云渲染包',
    desc: '先落地可独立安装的 `@ydesign/node`：服务端 / 批处理渲染画布 JSON 出图，作为后续布局排版增强的基础。',
    tags: ['cloud', 'core'],
    votes: 81,
    comments: 14,
  },
  {
    id: 'excel-batch-render',
    status: 'in-progress',
    title: '批量套版（Excel 出图）',
    desc: '同一模板套入 Excel / 表格里的文案与图片数据，依赖 `@ydesign/node` 批量渲染导出，适合证件照、海报等场景。',
    tags: ['cloud', 'react'],
    votes: 84,
    comments: 13,
  },
  {
    id: 'ai-outpaint',
    status: 'in-progress',
    title: '智能扩图',
    desc: '按画布尺寸向外扩展画面，保留主体构图。',
    tags: ['ai', 'react'],
    votes: 89,
    comments: 16,
  },
  {
    id: 'ai-bg-gen',
    status: 'in-progress',
    title: '背景生成',
    desc: '为画布 / 主体一键生成背景，可自备推理后端。',
    tags: ['ai', 'react'],
    votes: 92,
    comments: 18,
  },
  {
    id: 'avatar-leaderboard',
    status: 'in-progress',
    title: '头像榜单',
    desc: '头像类设计场景的榜单展示与相关编辑能力。',
    tags: ['react', 'ai'],
    votes: 37,
    comments: 5,
  },

  /* ===== 已发布 ===== */
  {
    id: 'multi-page',
    status: 'shipped',
    title: '多页功能',
    desc: 'pages API + 底部 Pages 缩略图条，单画布多份 JSON，支持加载 / 导出与撤销时间线。',
    tags: ['core', 'react'],
    votes: 95,
    comments: 26,
  },
  {
    id: 'ai-inpaint-cutout',
    status: 'shipped',
    title: 'AI 消除笔与 AI 抠图',
    desc: '含 SidePanel 面板交互与 Toolbar 入口：涂抹 / 框选 / 圈选消除，以及一键抠图。',
    tags: ['ai', 'core', 'react'],
    votes: 118,
    comments: 33,
  },
  {
    id: 'guidelines',
    status: 'shipped',
    title: '智能参考线与吸附',
    desc: '拖拽时自动显示居中 / 等距 / 对齐辅助线，两阶段触发（先提示再吸附）。',
    tags: ['core', 'perf'],
    votes: 61,
    comments: 9,
  },
  {
    id: 'image-stroke',
    status: 'shipped',
    title: '图片智能描边',
    desc: '根据透明通道自动识别边缘，支持虚线 / 内外描边。',
    tags: ['core'],
    votes: 47,
    comments: 11,
  },
];

/* ================= sub components ================= */

function TagChip({ tagKey }) {
  const tag = TAGS[tagKey];
  if (!tag) return null;
  return <span className={clsx(styles.tag, styles[tag.className])}>{tag.label}</span>;
}

function Card({ item, voted, onVote }) {
  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <button
          type="button"
          className={clsx(styles.voteBtn, voted && styles.voteBtnActive)}
          onClick={() => onVote(item.id)}
          aria-label={translate({ id: 'roadmap.vote.aria', message: '投票支持' })}
        >
          <ArrowUp />
          <span>{item.votes + (voted ? 1 : 0)}</span>
        </button>

        <div className={styles.cardBody}>
          <h3 className={styles.cardTitle}>
            {translate({ id: `roadmap.item.${item.id}.title`, message: item.title })}
          </h3>
          <p className={styles.cardDesc}>
            {translate({ id: `roadmap.item.${item.id}.desc`, message: item.desc })}
          </p>
          <div className={styles.cardFooter}>
            <div className={styles.tagList}>
              {item.tags.map(t => (
                <TagChip key={t} tagKey={t} />
              ))}
            </div>
            <div className={styles.commentCount}>
              <MessageCircle />
              <span>{item.comments}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Column({ column, items, voted, onVote }) {
  return (
    <div className={styles.column}>
      <div className={styles.columnHeader}>
        <span className={styles.columnEmoji}>{column.emoji}</span>
        <h2 className={styles.columnTitle}>{translate({ id: column.titleKey, message: column.title })}</h2>
        <span className={styles.columnCount}>{items.length}</span>
      </div>
      <div className={styles.columnBody}>
        {items.length === 0 ? (
          <div className={styles.columnEmpty}>
            <Translate id="roadmap.column.empty">暂无</Translate>
          </div>
        ) : (
          items.map(item => <Card key={item.id} item={item} voted={voted.has(item.id)} onVote={onVote} />)
        )}
      </div>
    </div>
  );
}

/* ================= page ================= */

export default function Roadmap() {
  const { siteConfig } = useDocusaurusContext();

  // 本地投票状态(纯前端演示,刷新后不保留)
  const [voted, setVoted] = useState(() => new Set());

  const onVote = id => {
    setVoted(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const itemsByStatus = useMemo(() => {
    const map = {};
    for (const col of COLUMNS) map[col.id] = [];
    for (const it of ITEMS) {
      if (map[it.status]) map[it.status].push(it);
    }
    // 每列按投票数倒序
    for (const key in map) {
      map[key].sort((a, b) => b.votes - a.votes);
    }
    return map;
  }, []);

  return (
    <Layout
      title={translate({
        id: 'page.roadmap.meta.title',
        message: `路线图 | ${siteConfig.title}`,
        description: 'The meta title of the roadmap page',
      })}
      description={translate({
        id: 'page.roadmap.meta.description',
        message: 'Ydesign 正在计划与开发的功能 —— 欢迎投票与提议。',
        description: 'The meta description of the roadmap page',
      })}
    >
      <main className={styles.root}>
        {/* 顶部标题区 */}
        <header className={styles.header}>
          <div className={styles.kicker}>ROADMAP</div>
          <h1 className={styles.title}>
            <Translate id="page.roadmap.heading">路线图</Translate>
          </h1>
          <p className={styles.subtitle}>
            <Translate id="page.roadmap.subtitle">
              下面展示的是 Ydesign 正在评估、计划和开发中的功能。页面上的投票数会直接影响我们的优先级排期。
            </Translate>
          </p>

          <div className={styles.headerActions}>
            <a
              className={styles.ctaPrimary}
              href="https://github.com/liaojunhao/react-fabric-editor/discussions/categories/ideas"
              target="_blank"
              rel="noreferrer"
            >
              <Translate id="page.roadmap.cta.submit">提一个新想法</Translate>
              <ExternalLink />
            </a>
            <a className={styles.ctaSecondary} href="https://github.com/liaojunhao/react-fabric-editor/discussions" target="_blank" rel="noreferrer">
              <Translate id="page.roadmap.cta.discuss">去社区讨论</Translate>
            </a>
          </div>

          <div className={styles.legend}>
            {COLUMNS.map(c => (
              <div key={c.id} className={styles.legendItem}>
                <span className={styles.legendEmoji}>{c.emoji}</span>
                <span>{c.title}</span>
              </div>
            ))}
          </div>
        </header>

        {/* 四列看板 */}
        <div className={styles.board}>
          {COLUMNS.map(column => (
            <Column key={column.id} column={column} items={itemsByStatus[column.id] || []} voted={voted} onVote={onVote} />
          ))}
        </div>

        {/* 底部说明 */}
        <footer className={styles.footnote}>
          <p>
            <Translate id="page.roadmap.footnote.1">📌 路线图仅表示方向,不承诺具体发布时间。大版本与 API 破坏性变更请以</Translate>
            &nbsp;
            <Link to="/changelog">
              <Translate id="page.roadmap.footnote.changelog">更新日志</Translate>
            </Link>
            &nbsp;
            <Translate id="page.roadmap.footnote.2">与博客公告为准。</Translate>
          </p>
          <p>
            <Translate id="page.roadmap.footnote.3">🙏 本页投票数仅作演示。正式版将接入 GitHub Discussions,统一以仓库里的 👍 数为准。</Translate>
          </p>
        </footer>
      </main>
    </Layout>
  );
}
