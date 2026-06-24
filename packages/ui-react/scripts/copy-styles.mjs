/**
 * 把 src 下所有 .css 文件按相同结构拷到 dist/，并合并出一个总的 dist/style.css。
 *
 * tsc 不处理 .css 文件——但组件 .tsx 里 `import './button.css'` 编译后会保留这条
 * import 语句，让消费方的 bundler（vite / webpack）按需加载。
 */
import { readdir, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const srcDir = resolve(root, 'src');
const distDir = resolve(root, 'dist');

async function* walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      yield* walk(full);
    } else if (entry.name.endsWith('.css')) {
      yield full;
    }
  }
}

const cssFiles = [];
for await (const file of walk(srcDir)) cssFiles.push(file);

cssFiles.sort();

/**
 * 在 turbo 并发模式下，clean.mjs 可能瞬间清空 dist/ 与本脚本竞争。
 * 对 ENOENT 自动 retry 一次即可恢复。
 */
const withRetry = async (op) => {
  try {
    await op();
  } catch (e) {
    if (e?.code !== 'ENOENT') throw e;
    await op();
  }
};

await mkdir(distDir, { recursive: true });

// 1) 按相同相对路径拷到 dist/
for (const file of cssFiles) {
  const rel = relative(srcDir, file);
  const dest = resolve(distDir, rel);
  await withRetry(async () => {
    await mkdir(dirname(dest), { recursive: true });
    await copyFile(file, dest);
  });
}

// 2) 合并出 dist/style.css（一次性引入所有组件样式的便利入口）
const combined = await Promise.all(
  cssFiles.map(async file => {
    const rel = relative(srcDir, file);
    const content = await readFile(file, 'utf8');
    return `/* === ${rel} === */\n${content.trim()}\n`;
  })
);
await withRetry(async () => {
  await mkdir(distDir, { recursive: true });
  await writeFile(resolve(distDir, 'style.css'), combined.join('\n'), 'utf8');
});

console.log(`[ui-react] copied ${cssFiles.length} css files + merged to dist/style.css`);
