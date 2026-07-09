/**
 * ui-tokens dev —— 监视 tokens.css 变更并同步 dist/style.css，同时 tsc --watch。
 */
import { spawn, spawnSync } from 'node:child_process';
import { watch } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const tokensCss = resolve(root, 'src/tokens.css');
const copyScript = resolve(__dirname, 'copy-css.mjs');
const tscBin = resolve(root, 'node_modules/typescript/bin/tsc');

const log = msg => console.log(`[ui-tokens/dev] ${msg}`);

log('copy tokens.css → dist/style.css');
const initialCopy = spawnSync(process.execPath, [copyScript], { stdio: 'inherit', cwd: root });
if (initialCopy.status !== 0) process.exit(initialCopy.status ?? 1);

log('initial tsc...');
const initialTsc = spawnSync(process.execPath, [tscBin], { stdio: 'inherit', cwd: root });
if (initialTsc.status !== 0) process.exit(initialTsc.status ?? 1);

let copyTimer = null;
const fireCopy = () => {
  if (copyTimer) clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    const child = spawn(process.execPath, [copyScript], { stdio: 'inherit' });
    child.on('error', err => console.error('[ui-tokens/dev] copy failed:', err));
  }, 80);
};

watch(tokensCss, { persistent: true }, () => {
  log('tokens.css changed');
  fireCopy();
});
log(`watching ${tokensCss}`);

const tsc = spawn(process.execPath, [tscBin, '--watch'], { stdio: 'inherit', cwd: root });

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
