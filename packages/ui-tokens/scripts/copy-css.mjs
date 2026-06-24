import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const srcCss = resolve(root, 'src/tokens.css');
const distCss = resolve(root, 'dist/style.css');
const content = readFileSync(srcCss, 'utf8');

/**
 * 写入并自动 retry —— 在 turbo 并发模式下，clean.mjs 可能瞬间清空 dist/，
 * 与本脚本的 mkdir 竞争。一次 retry 即可恢复。
 */
const writeWithRetry = () => {
  mkdirSync(dirname(distCss), { recursive: true });
  try {
    writeFileSync(distCss, content, 'utf8');
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    mkdirSync(dirname(distCss), { recursive: true });
    writeFileSync(distCss, content, 'utf8');
  }
};

writeWithRetry();
console.log(`[ui-tokens] copied ${srcCss} -> ${distCss}`);
