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
    id: 'vue-package',
    status: 'ideas',
    title: '@ydesign/vue 官方包',
    desc: '和 React 版 API 对齐、共享 @ydesign/core 的 Vue 3 UI 层。',
    tags: ['vue'],
    votes: 87,
    comments: 23,
  },
  {
    id: 'collab',
    status: 'ideas',
    title: '多人协同编辑',
    desc: '基于 CRDT 的实时协同，多光标、细粒度权限。',
    tags: ['core', 'cloud'],
    votes: 142,
    comments: 41,
  },
  {
    id: 'svg-export',
    status: 'ideas',
    title: '原生 SVG 导出',
    desc: '将画布导出为可继续编辑的 SVG 文件(而不是位图)。',
    tags: ['core'],
    votes: 38,
    comments: 7,
  },
  {
    id: 'mobile-gesture',
    status: 'ideas',
    title: '移动端手势增强',
    desc: '长按、三指撤销、双指旋转等更自然的触屏交互。',
    tags: ['mobile', 'core'],
    votes: 21,
    comments: 4,
  },
  {
    id: 'pptx-editor',
    status: 'ideas',
    title: 'PPTX 演示稿编辑',
    desc: '导入 .pptx 文件,按页编辑,再导出回 .pptx —— 把 Ydesign 变成浏览器里的 PowerPoint。',
    tags: ['core', 'react'],
    votes: 58,
    comments: 12,
  },

  /* ===== 计划中 ===== */
  {
    id: 'context-menu',
    status: 'planned',
    title: '画布右键菜单组件',
    desc: '原生 <ContextMenu /> 组件,按类型注册 / items / transformer。',
    tags: ['react'],
    votes: 64,
    comments: 12,
  },
  {
    id: 'tooltip',
    status: 'planned',
    title: '浮动 Tooltip 工具条',
    desc: '跟随选中元素的悬浮操作条,支持按类型切换。',
    tags: ['react'],
    votes: 52,
    comments: 8,
  },
  {
    id: 'multi-scene',
    status: 'planned',
    title: '多页设计(Multi-Scene / Pages)',
    desc: 'core SceneHandler 切页事务 + store.scenes API + 底部 Pages 缩略图条。单 canvas 多份 JSON，非多画布。详见 docs/architecture/multi-page-scenes.md。',
    tags: ['core', 'react'],
    votes: 95,
    comments: 26,
  },
  {
    id: 'load-more-grid',
    status: 'planned',
    title: 'ImagesGrid 原生无限滚动',
    desc: '内置 loadMore 回调,配合 SWR / TanStack Query 零配置使用。',
    tags: ['react'],
    votes: 29,
    comments: 6,
  },
  {
    id: 'ai-docs-demos',
    status: 'planned',
    title: 'AI 接入文档 + 官方 Demo',
    desc: '公开「提示词→JSON→画布 / 文案改写 / 消除笔自备 endpoint」文档与可复制示例；模型由集成方接入。',
    tags: ['ai', 'docs'],
    votes: 56,
    comments: 8,
  },
  {
    id: 'ai-provider-contract',
    status: 'planned',
    title: 'AiProvider 薄契约（示例层）',
    desc: '定义 rewriteText / generateLayoutJSON / removeBackground / inpaint 接口形状；不绑定单一 LLM，不进 core。',
    tags: ['ai', 'react'],
    votes: 41,
    comments: 5,
  },
  {
    id: 'ai-agent-layout-poc',
    status: 'ideas',
    title: '自然语言 → 简版 Layout JSON PoC',
    desc: '限定几种版面结构,让 Agent 生成可 loadJSON 的设计稿;用于演示而非通用自动排版。',
    tags: ['ai', 'core'],
    votes: 73,
    comments: 11,
  },

  /* ===== 开发中 ===== */
  {
    id: 'cloud-render-v2',
    status: 'in-progress',
    title: '云渲染 API v2',
    desc: '支持 8× multiplier、批量渲染任务、Webhook 回调。',
    tags: ['cloud'],
    votes: 71,
    comments: 14,
  },
  {
    id: 'ai-bg-remove',
    status: 'in-progress',
    title: 'AI 背景移除',
    desc: '一键抠图,集成进图片工具栏;可自行接入推理后端。',
    tags: ['ai', 'react'],
    votes: 118,
    comments: 33,
  },
  {
    id: 'vue-m1',
    status: 'in-progress',
    title: '@ydesign/vue Alpha',
    desc: 'Workspace / Toolbar / SidePanel 骨架先行,先在内部灰度。',
    tags: ['vue'],
    votes: 44,
    comments: 9,
  },

  /* ===== 已发布 ===== */
  {
    id: 'inpaint',
    status: 'shipped',
    title: 'AI 消除笔(涂抹 / 框选 / 圈选)',
    desc: '在 @ydesign/core 0.1.9 发布,可导出黑白 mask 给后端处理。',
    tags: ['ai', 'core'],
    votes: 103,
    comments: 18,
  },
  {
    id: 'image-stroke',
    status: 'shipped',
    title: '图片智能描边',
    desc: '根据透明通道自动识别边缘,支持虚线 / 内外描边。',
    tags: ['core'],
    votes: 47,
    comments: 11,
  },
  {
    id: 'i18n-site',
    status: 'shipped',
    title: '文档站中英双语',
    desc: '默认中文,英文通过 Docusaurus i18n 切换。',
    tags: ['docs'],
    votes: 16,
    comments: 3,
  },
  {
    id: 'guidelines',
    status: 'shipped',
    title: '智能参考线与吸附',
    desc: '拖拽时自动显示居中 / 等距 / 对齐辅助线。',
    tags: ['core', 'perf'],
    votes: 61,
    comments: 9,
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
          <h3 className={styles.cardTitle}>{item.title}</h3>
          <p className={styles.cardDesc}>{item.desc}</p>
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
        <h2 className={styles.columnTitle}>{column.title}</h2>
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
