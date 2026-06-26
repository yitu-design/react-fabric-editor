/**
 * Vite library build config - ESM 产物
 *
 * 参考 Polotno 的产物策略：
 * - 多入口（支持子路径 import）
 * - 依赖内联到各模块文件中（不生成 _vendor/_virtual）
 * - 输出干净的 dist/ 目录结构
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import tailwindcss from '@tailwindcss/vite';
import { argv } from 'node:process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { globSync } from 'glob';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** dev.mjs 开启：vite watch 仅监听 src/**（上游 CSS 由 dev.mjs 间接触发） */
const watchUpstream = process.env.REACT_EDITOR_WATCH_UPSTREAM === '1';
/** vite build --watch：不清空 dist，防止 .d.ts 在 CSS 触发的重建中被删掉 */
const isWatch = argv.includes('--watch');

function getEntries(): Record<string, string> {
  const files = globSync('src/**/*.{ts,tsx}', {
    cwd: __dirname,
    ignore: ['src/**/*.d.ts', 'src/**/__tests__/**', 'src/**/*.test.*'],
  });
  return Object.fromEntries(
    files.map(file => {
      const key = file.replace(/^src\//, '').replace(/\.(tsx?|ts)$/, '');
      return [key, resolve(__dirname, file)];
    })
  );
}

const external = [
  /^react($|\/)/,
  /^react-dom($|\/)/,
  /^antd($|\/)/,
  /^mobx($|\/)/,
  /^mobx-react-lite($|\/)/,
  /^mobx-state-tree($|\/)/,
  /^styled-components($|\/)/,
  /^@ydesign\/core($|\/)/,
  /^@ydesign\/ui-tokens($|\/)/,
  /^@ydesign\/editor-store($|\/)/,
  /^@ydesign\/ui-react($|\/)/,
  /^@ark-ui\/react($|\/)/,
];

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    dts({
      tsconfigPath: resolve(__dirname, 'tsconfig.build.json'),
      // 指定 entryRoot 为 src/，让 .d.ts 输出时去掉 src/ 前缀
      entryRoot: resolve(__dirname, 'src'),
    }),
  ],
  build: {
    target: 'es2020',
    outDir: 'dist',
    // watch 模式保留已有 .d.ts；生产构建仍全量清空 dist
    emptyOutDir: !isWatch,
    sourcemap: false,
    cssCodeSplit: false,
    minify: 'esbuild',
    ...(watchUpstream && isWatch
      ? {
          watch: {
            // 仅监听本包源码；上游 CSS 由 dev.mjs touch globals.css 间接触发重建
            include: [resolve(__dirname, 'src/**')],
          },
        }
      : {}),
    lib: {
      entry: getEntries(),
      formats: ['es'],
      cssFileName: 'style',
    },
    rollupOptions: {
      external,
      output: {
        // 不使用 preserveModules —— 让 Rollup 自动做 tree-shaking + 内联
        // 依赖代码会被合并到引用它们的模块文件中（和 Polotno 一致）
        //
        // 使用函数形式的 entryFileNames 来保持目录结构
        // 例如：src/toolbar/zoom-buttons.tsx → dist/toolbar/zoom-buttons.js
        entryFileNames: chunkInfo => {
          // 对于我们的源码模块，保持相对 src/ 的目录结构
          if (chunkInfo.facadeModuleId) {
            const id = chunkInfo.facadeModuleId;
            // 匹配 src/ 下的文件
            if (id.includes('/src/') || id.startsWith(resolve(__dirname, 'src'))) {
              const relativePath = id
                .replace(resolve(__dirname) + '/', '')
                .replace(/^src\//, '')
                .replace(/\.(tsx?|ts)$/, '');
              return relativePath + '.js';
            }
          }
          return '[name].js';
        },
        // 共享依赖提取为独立 chunks（避免重复打包）
        chunkFileNames: chunkInfo => {
          // 检查所有 moduleIds，找到第一个来自 node_modules 的模块
          const nodeModulesId = chunkInfo.moduleIds?.find(id => /node_modules\//.test(id));
          if (nodeModulesId) {
            const m = nodeModulesId.match(/node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?((?:@[^/]+\/)?[^/]+)/);
            if (m) {
              const pkg = m[1].replace('/', '__');
              return `vendor/${pkg}.js`;
            }
          }
          // workspace 包（如 @ydesign/core）也提取到 vendor/ 目录
          const workspaceId = chunkInfo.moduleIds?.find(id => /\/packages\/core\//.test(id));
          if (workspaceId) {
            return 'vendor/ydesign__core.js';
          }
          return '[name]-[hash].js';
        },
        assetFileNames: '[name].[ext]',
      },
    },
  },
});
