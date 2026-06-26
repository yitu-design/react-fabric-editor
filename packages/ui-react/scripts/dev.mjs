/**
 * Dev launcher —— 先做一次完整 tsc 编译，再跑 CSS 监视 + tsc --watch。
 *
 * 避免 turbo dev 与 ui-react#build 并行时 clean dist 与 watch 写文件竞态（ENOTEMPTY）。
 */
import { accessSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { watch } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const srcDir = resolve(root, 'src');
const copyScript = resolve(__dirname, 'copy-styles.mjs');
const tscBin = resolve(root, 'node_modules/typescript/bin/tsc');
const tokensThemes = resolve(root, '../ui-tokens/dist/themes.js');

const log = (msg) => console.log(`[ui-react/dev] ${msg}`);

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/** 与 ui-tokens#dev 并行时，等待其首次 tsc 产出 */
const waitForUiTokens = async (timeoutMs = 60_000) => {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      accessSync(tokensThemes);
      return;
    } catch {
      await sleep(100);
    }
  }
  throw new Error('[ui-react/dev] timeout waiting for @ydesign/ui-tokens dist (is ui-tokens dev running?)');
};

log('waiting for @ydesign/ui-tokens dist...');
await waitForUiTokens();

// 1) 首次编译（不 clean，与 build 脚本区分）
log('initial tsc...');
const initial = spawnSync(process.execPath, [tscBin], { stdio: 'inherit', cwd: root });
if (initial.status !== 0) process.exit(initial.status ?? 1);

// 2) 拷贝 CSS
await import('./copy-styles.mjs');

// 3) 监视 src 下 .css 变化，触发 copy-styles 重新拷贝
let copyTimer = null;
const fireCopy = () => {
  if (copyTimer) clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    const child = spawn(process.execPath, [copyScript], { stdio: 'inherit' });
    child.on('error', err => console.error('[ui-react/dev] copy failed:', err));
  }, 80);
};
watch(srcDir, { persistent: true, recursive: true }, (event, filename) => {
  if (filename && filename.endsWith('.css')) fireCopy();
});
log(`watching ${srcDir}/**/*.css`);

// 4) tsc --watch
const tsc = spawn(process.execPath, [tscBin, '--watch'], {
  stdio: 'inherit',
  cwd: root,
});

const cleanup = () => {
  try {
    tsc.kill('SIGTERM');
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
tsc.on('exit', code => process.exit(code ?? 0));
