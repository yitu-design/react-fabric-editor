#!/usr/bin/env node
/**
 * sync-changelog.mjs
 *
 * 把各个发布包的 CHANGELOG.md 同步到 docs 站的中文汇总页
 * （`apps/docs/src/pages/changelog.md`）。
 *
 * - 单包 CHANGELOG.md 是中文唯一数据源
 * - 英文版 docs（`apps/docs/i18n/en/...`）保持人工翻译，本脚本不动它
 * - 在每个 changesets `version` 之后自动调用，详见根 package.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const TARGET = path.join(ROOT, 'apps/docs/src/pages/changelog.md');

/** 待同步的发布包，按依赖层级从底到顶排列 */
const PACKAGES = [
  {
    name: '@ydesign/ui-tokens',
    npm: '@ydesign/ui-tokens',
    description: '跨框架共享的设计 tokens：CSS variables + Tailwind preset + TS 常量。',
    changelogPath: path.join(ROOT, 'packages/ui-tokens/CHANGELOG.md'),
    pkgJsonPath: path.join(ROOT, 'packages/ui-tokens/package.json'),
  },
  {
    name: '@ydesign/ui-react',
    npm: '@ydesign/ui-react',
    description: 'React UI 组件库，基于 Ark UI 状态机 + @ydesign/ui-tokens。',
    changelogPath: path.join(ROOT, 'packages/ui-react/CHANGELOG.md'),
    pkgJsonPath: path.join(ROOT, 'packages/ui-react/package.json'),
  },
  {
    name: '@ydesign/core',
    npm: '@ydesign/core',
    description: '画布渲染核心，封装 Fabric.js v6，面向开发者的零 UI 依赖库。',
    changelogPath: path.join(ROOT, 'packages/core/CHANGELOG.md'),
    pkgJsonPath: path.join(ROOT, 'packages/core/package.json'),
  },
  {
    name: '@ydesign/editor-store',
    npm: '@ydesign/editor-store',
    description: '框架无关的编辑器业务状态：MobX-State-Tree store + Project 业务层。',
    changelogPath: path.join(ROOT, 'packages/editor-store/CHANGELOG.md'),
    pkgJsonPath: path.join(ROOT, 'packages/editor-store/package.json'),
  },
  {
    name: '@ydesign/react-editor',
    npm: '@ydesign/react-editor',
    description: '官方 React 编辑器 UI 层，基于 @ydesign/ui-react + MobX + mobx-state-tree。',
    changelogPath: path.join(ROOT, 'packages/react-editor/CHANGELOG.md'),
    pkgJsonPath: path.join(ROOT, 'packages/react-editor/package.json'),
  },
];

/**
 * 截取单包 CHANGELOG.md 的 "正文部分"，去掉头部说明和底部链接定义。
 * 头部以第一个 `## [version]` 开始，结尾在 `[Unreleased]:` 链接定义之前结束。
 */
function extractBody(raw) {
  const lines = raw.split('\n');
  const startIdx = lines.findIndex(l => /^##\s/.test(l));
  if (startIdx === -1) return '';

  let endIdx = lines.length;
  for (let i = lines.length - 1; i >= startIdx; i--) {
    if (/^\[[^\]]+\]:\s+https?:/.test(lines[i])) {
      endIdx = i;
    } else if (lines[i].trim() !== '' && endIdx !== lines.length) {
      break;
    }
  }
  return lines.slice(startIdx, endIdx).join('\n').trimEnd();
}

/** 把单包的 `## [x.y.z] - date` 标题从 `##` 降级为 `###`，匹配 docs 风格 */
function downgradeHeadings(body) {
  return body
    .split('\n')
    .map(line => {
      // ## [Unreleased] / ## [0.3.0] - 2026-06-22 → ### 0.3.0
      const versionMatch = line.match(/^##\s+\[([^\]]+)\](?:\s*-\s*(.+))?\s*$/);
      if (versionMatch) {
        const version = versionMatch[1];
        const date = versionMatch[2];
        if (version.toLowerCase() === 'unreleased') {
          return ''; // 汇总页不展示 Unreleased
        }
        return date ? `### ${version} _（${date}）_` : `### ${version}`;
      }
      // 二级章节 ### Added / ### Changed → 加粗段
      const sectionMatch = line.match(/^###\s+(.+)$/);
      if (sectionMatch) {
        return `**${sectionMatch[1]}**`;
      }
      return line;
    })
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');
}

/**
 * 去掉跨包相对链接 `[label](../<pkg>/CHANGELOG.md#anchor)`。
 * 这类链接在 GitHub/npm 查看单包 CHANGELOG 时有效，但同步进 docs 汇总页后
 * 会变成死链（docs 站没有 `../core/CHANGELOG.md` 这个文件）。这里降级为纯文本，
 * 保留可读性的同时消除 Docusaurus 的 broken links 警告。
 */
function stripCrossPackageChangelogLinks(body) {
  return body.replace(/\[([^\]]+)\]\((?:\.\.?\/)[^)]*CHANGELOG\.md[^)]*\)/g, '$1');
}

function readPackageVersion(pkgJsonPath) {
  const json = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
  return json.version;
}

function buildHeader() {
  return [
    '---',
    'title: 更新日志',
    'description: Ydesign 各个包的版本更新记录',
    '---',
    '',
    '{/* 本文件由 scripts/sync-changelog.mjs 自动生成，不要手工修改 —— 源为各包 CHANGELOG.md */}',
    '',
    '# 更新日志',
    '',
    'Ydesign 由多个独立发布的包组成，每个包都按自己的节奏迭代。本页汇总它们各自的版本历史。',
    '',
    '> 📦 版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)（SemVer）。从 **v1.0** 开始，我们保证公共 API 的破坏性变更都会通过主版本号体现。',
    '',
  ].join('\n');
}

function buildSummaryTable() {
  const rows = PACKAGES.map(pkg => {
    const version = readPackageVersion(pkg.pkgJsonPath);
    return `| \`${pkg.name}\` | \`${pkg.npm}\` | **${version}** | 公开预览 |`;
  });
  return [
    '',
    '| 包 | npm | 当前版本 | 状态 |',
    '| --- | --- | --- | --- |',
    ...rows,
    '| `@ydesign/vue-editor` | —— | —— | 规划中 |',
    '',
    '目前所有公开包仍处于 **0.x 阶段**，部分接口可能随反馈调整。**v1.0 稳定版将与博客 [《Ydesign SDK v1.0 正式发布》](/blog/ydesign-sdk-v1) 一起发布。**',
    '',
    '---',
    '',
  ].join('\n');
}

function buildPackageSection(pkg) {
  if (!fs.existsSync(pkg.changelogPath)) {
    console.warn(`[sync-changelog] 跳过 ${pkg.name}：找不到 ${pkg.changelogPath}`);
    return '';
  }
  const raw = fs.readFileSync(pkg.changelogPath, 'utf8');
  const body = stripCrossPackageChangelogLinks(downgradeHeadings(extractBody(raw)));
  return [
    '',
    `## \`${pkg.name}\``,
    '',
    pkg.description,
    '',
    body,
    '',
    '---',
    '',
  ].join('\n');
}

function buildFooter() {
  return [
    '## `@ydesign/vue-editor`',
    '',
    '基于 Vue 3 + Pinia 的官方 UI 层。',
    '',
    '### 未发布（规划中）',
    '',
    '- 与 `@ydesign/react-editor` API 对齐',
    '- 共享 `@ydesign/core`，JSON 数据格式完全互通',
    '- 详细路线图见 [Vue 集成](/docs/integrations/vue)',
    '',
    '---',
    '',
    '## v1.0 发布计划',
    '',
    'v1.0 会同时发布以下包：',
    '',
    '- `@ydesign/core@1.0.0`',
    '- `@ydesign/react-editor@1.0.0`',
    '- `@ydesign/vue-editor@1.0.0-beta.1`',
    '',
    '进入 v1.0 后：',
    '',
    '- ✅ 公共 API 进入稳定期，破坏性变更会走主版本号',
    '- ✅ `@ydesign/core` 与 `@ydesign/react-editor` 的 JSON schema 进入锁定，未来所有版本向后兼容',
    '- ✅ 发布公告、升级指南会同步发布在 [博客](/blog) 中',
    '',
    '---',
    '',
    '> 有反馈或想法？欢迎到 [GitHub Issues](https://github.com/liaojunhao/react-fabric-editor/issues) 一起讨论。',
    '',
  ].join('\n');
}

function main() {
  const out = [
    buildHeader(),
    buildSummaryTable(),
    ...PACKAGES.map(buildPackageSection),
    buildFooter(),
  ].join('');

  fs.mkdirSync(path.dirname(TARGET), { recursive: true });
  fs.writeFileSync(TARGET, out, 'utf8');
  console.log(`[sync-changelog] 已写入 ${path.relative(ROOT, TARGET)}`);
}

main();
