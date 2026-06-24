/**
 * Dev launcher —— 同时跑 CSS 监视 + tsc --watch。
 *
 * 用 Node 内置 child_process（零依赖、跨平台），避免 shell `&` 后台 + Ctrl+C
 * 孤儿进程的坑。
 */
import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const srcDir = resolve(root, 'src');
const copyScript = resolve(__dirname, 'copy-styles.mjs');

const log = (msg) => console.log(`[ui-react/dev] ${msg}`);

// 1) 第一次 copy（同步等待完成，让 dist 里的 CSS 立即就绪）
await import('./copy-styles.mjs');

// 2) 监视 src 下 .css 变化，触发 copy-styles 重新拷贝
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

// 3) 跑 tsc --watch（前台，输出直接给到 turbo）
const tsc = spawn(process.execPath, [resolve(root, 'node_modules/typescript/bin/tsc'), '--watch'], {
  stdio: 'inherit',
  cwd: root,
});

// 4) Ctrl+C / 父进程关闭时清理子进程
const cleanup = () => {
  try { tsc.kill('SIGTERM'); } catch {}
};
process.on('SIGINT', () => { cleanup(); process.exit(0); });
process.on('SIGTERM', () => { cleanup(); process.exit(0); });
tsc.on('exit', code => process.exit(code ?? 0));
