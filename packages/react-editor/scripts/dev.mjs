/**
 * react-editor dev —— 稳定本地开发环境
 *
 * 策略：
 *   1. 等待上游 workspace 包首次产出 dist
 *   2. 首次完整 vite build —— 确保 dist/ 含完整 .js + .d.ts + style.css
 *   3. vite build --watch —— 增量构建 JS/CSS（watch 模式不清空 dist，保留类型声明）
 *
 * 类型声明由 vite-plugin-dts 在 TS 变更时增量更新。
 */
import { accessSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const packagesDir = resolve(root, '..');

const viteBin = resolve(root, 'node_modules/vite/bin/vite.js');

const UPSTREAM_MARKERS = [
  { label: '@ydesign/core', path: resolve(packagesDir, 'core/dist/index.js') },
  { label: '@ydesign/editor-store', path: resolve(packagesDir, 'editor-store/dist/index.js') },
];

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
  env: process.env,
});
if (initial.status !== 0) process.exit(initial.status ?? 1);

log('starting vite build --watch...');
const viteWatch = spawn(process.execPath, [viteBin, 'build', '--watch'], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});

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
