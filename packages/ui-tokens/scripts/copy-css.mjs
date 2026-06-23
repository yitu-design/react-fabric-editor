import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const srcCss = resolve(root, 'src/tokens.css');
const distCss = resolve(root, 'dist/style.css');

mkdirSync(dirname(distCss), { recursive: true });
const content = readFileSync(srcCss, 'utf8');
writeFileSync(distCss, content, 'utf8');

console.log(`[ui-tokens] copied ${srcCss} -> ${distCss}`);
