import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const srcCss = resolve(root, 'src/tokens.css');
const distCss = resolve(root, 'dist/style.css');
const content = readFileSync(srcCss, 'utf8');

const sleepSync = ms => {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    /* spin */
  }
};

/** 开发态可能与 build#clean 并发写 dist，同步重试 */
for (let attempt = 0; attempt < 5; attempt++) {
  try {
    mkdirSync(dirname(distCss), { recursive: true });
    writeFileSync(distCss, content, 'utf8');
    break;
  } catch (e) {
    const retryable = e?.code === 'ENOENT' || e?.code === 'EINVAL' || e?.code === 'EBUSY';
    if (!retryable || attempt === 4) throw e;
    sleepSync(80 * (attempt + 1));
  }
}

console.log(`[ui-tokens] copied ${srcCss} -> ${distCss}`);
