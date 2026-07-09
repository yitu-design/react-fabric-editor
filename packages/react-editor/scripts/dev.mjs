/**
 * react-editor dev —— 稳定本地开发环境
 *
 * 策略（对齐 ui-react#dev）：
 *   1. 等待上游 workspace 包首次产出 dist
 *   2. 首次完整 vite build —— 确保 dist/ 含完整 .js + .d.ts + style.css
 *   3. vite build --watch —— 增量构建 JS/CSS（watch 模式不清空 dist，保留类型声明）
 *   4. fs.watch 上游 style.css —— touch globals.css 触发本包 CSS 重建（避免外部文件
 *      直接触发 vite watch 时 vite-plugin-dts 清空却不重建 .d.ts 的已知问题）
 *
 * 类型声明由 vite-plugin-dts 在 TS 变更时增量更新；CSS 触发的重建不会清空 dist。
 */
import { accessSync, utimesSync, watch } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const packagesDir = resolve(root, '..');

const viteBin = resolve(root, 'node_modules/vite/bin/vite.js');
const globalsCss = resolve(root, 'src/styles/globals.css');

const UPSTREAM_MARKERS = [
  { label: '@ydesign/ui-tokens', path: resolve(packagesDir, 'ui-tokens/dist/themes.js') },
  { label: '@ydesign/ui-react', path: resolve(packagesDir, 'ui-react/dist/index.js') },
  { label: '@ydesign/core', path: resolve(packagesDir, 'core/dist/index.js') },
  { label: '@ydesign/editor-store', path: resolve(packagesDir, 'editor-store/dist/index.js') },
];

/** 上游 CSS 变更时 touch 本文件，让 vite watch 通过 src/** 路径触发重建 */
const UPSTREAM_CSS = [
  resolve(packagesDir, 'ui-tokens/dist/style.css'),
  resolve(packagesDir, 'ui-react/dist/style.css'),
];

/** 上游 themes.js 变更时同样 touch，确保合并进 style.css 的 token 规则与运行时一致 */
const UPSTREAM_JS = [resolve(packagesDir, 'ui-tokens/dist/themes.js')];

const log = msg => console.log(`[react-editor/dev] ${msg}`);

const sleep = ms => new Promise(r => setTimeout(r, ms));

const waitForFile = async (filePath, label, timeoutMs = 120_000) => {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      accessSync(filePath);
      return;
    } catch {
      await sleep(100);
    }
  }
  throw new Error(`[react-editor/dev] timeout waiting for ${label} (${filePath})`);
};

log('waiting for upstream workspace packages...');
await Promise.all(UPSTREAM_MARKERS.map(({ label, path }) => waitForFile(path, label)));

log('initial vite build (full dist + declarations)...');
const initial = spawnSync(process.execPath, [viteBin, 'build'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, REACT_EDITOR_WATCH_UPSTREAM: '1' },
});
if (initial.status !== 0) process.exit(initial.status ?? 1);

log('starting vite build --watch...');
const viteWatch = spawn(process.execPath, [viteBin, 'build', '--watch'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, REACT_EDITOR_WATCH_UPSTREAM: '1' },
});

/** 上游 CSS 更新 → touch globals.css → vite 走 src 路径重建，.d.ts 得以保留 */
let upstreamTimer = null;
const refreshStyleSnapshot = () => {
  if (upstreamTimer) clearTimeout(upstreamTimer);
  upstreamTimer = setTimeout(() => {
    try {
      const now = new Date();
      utimesSync(globalsCss, now, now);
      log('upstream style.css changed → refreshing dist/style.css');
    } catch (err) {
      console.error('[react-editor/dev] failed to touch globals.css:', err);
    }
  }, 120);
};

for (const cssPath of UPSTREAM_CSS) {
  try {
    watch(cssPath, { persistent: true }, () => refreshStyleSnapshot());
    log(`watching ${cssPath}`);
  } catch (err) {
    console.warn(`[react-editor/dev] skip watching ${cssPath}:`, err);
  }
}

for (const jsPath of UPSTREAM_JS) {
  try {
    watch(jsPath, { persistent: true }, () => refreshStyleSnapshot());
    log(`watching ${jsPath}`);
  } catch (err) {
    console.warn(`[react-editor/dev] skip watching ${jsPath}:`, err);
  }
}

const cleanup = () => {
  try {
    viteWatch.kill('SIGTERM');
  } catch {
    /* ignore */
  }
};

process.on('SIGINT', () => {
  cleanup();
  process.exit(0);
});
process.on('SIGTERM', () => {
  cleanup();
  process.exit(0);
});

viteWatch.on('exit', code => process.exit(code ?? 0));
