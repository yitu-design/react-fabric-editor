/**
 * Vite library build config
 *
 * 设计目标：
 * 1. **多入口** —— 复现 tsup 之前的"按子路径 import"的能力
 *    例如：`@ydesign/react-editor/toolbar/zoom-buttons` 仍可用
 * 2. **保留目录结构** —— 用 rollup 的 `preserveModules` 让产物按 src 结构输出
 *    （和原 package.json 里 `./toolbar/*` 这种通配 exports 配合）
 * 3. **自包含 CSS** —— Tailwind v4 通过 `@tailwindcss/vite` 真正编译，
 *    扫描 src 下所有 .tsx 把用到的 utility 生成出来；产物 `dist/style.css`
 *    用户引一次即可，无需自己装 Tailwind
 * 4. **生成 .d.ts** —— `vite-plugin-dts` 输出与 .js 一一对应的类型文件
 * 5. **不打包 peer deps** —— react / antd / fabric 等由消费方提供
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import tailwindcss from '@tailwindcss/vite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { globSync } from 'glob';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * 自动收集 src 下所有 .ts / .tsx 作为入口
 * （除 .d.ts、__tests__ 之类）
 *
 * 命名格式：相对 src 的路径作 key，绝对路径作 value
 *   'toolbar/zoom-buttons' → /abs/src/toolbar/zoom-buttons.tsx
 *
 * 这样 rollup 产出会自动得到 dist/toolbar/zoom-buttons.js 这种结构。
 */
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
      // 与 rollup 的 preserveModules 输出保持一一对应
      entryRoot: resolve(__dirname, 'src'),
      // 不显式传 outDir / outDirs：默认会沿用 build.outDir（也就是 dist），
      // 这样配置只在一处维护，避免分歧
    }),
  ],
  build: {
    target: 'es2020',
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    cssCodeSplit: false, // 所有 CSS 合并到 dist/style.css 一份
    minify: 'esbuild',
    lib: {
      entry: getEntries(),
      formats: ['es'],
      // 明确指定 CSS 产物名为 style.css（cssCodeSplit:false 时只有一份），
      // 这样 package.json 里的 `./style.css → ./dist/style.css` 映射就稳定了
      cssFileName: 'style',
    },
    rollupOptions: {
      // peer deps 不打包：保持小体积、避免重复 React 实例
      external: [
        // React 全家桶（含子路径 react-dom/client、react/jsx-runtime 等）
        /^react($|\/)/,
        /^react-dom($|\/)/,
        /^antd($|\/)/,
        /^mobx($|\/)/,
        /^mobx-react-lite($|\/)/,
        /^mobx-state-tree($|\/)/,
        /^react-sortablejs($|\/)/,
        /^styled-components($|\/)/,
        /^@ydesign\/core($|\/)/,
        /^fabric($|\/)/,
        /^lucide-react($|\/)/,
        // 用户自己装（产物更小、利于 dedupe）
        /^axios($|\/)/,
        /^es-toolkit($|\/)/,
        /^clsx($|\/)/,
        /^tailwind-merge($|\/)/,
        /^uuid($|\/)/,
        /^react-overflow-list($|\/)/,
        /^react-window($|\/)/,
      ],
      output: {
        // 保持目录结构：dist/toolbar/zoom-buttons.js 而不是 dist/zoom-buttons.js
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: '[name].js',
        // 资源文件名：css 走 [name].css（cssCodeSplit:false 时只产出一个，
        // 它的名字由 vite 决定 —— 默认是入口名；用 [name].[ext] 模板足够）
        assetFileNames: '[name].[ext]',
      },
    },
  },
});
