/**
 * Vite library build config - Bundle 产物（自包含，类似 Polotno）
 *
 * 设计目标：
 * 1. **完全自包含** —— 所有依赖（React/mobx/antd/styled-components）都打进一个文件
 * 2. **单文件** —— 用户只需加载 react-editor.bundle.js + style.css
 * 3. **UMD 格式** —— 支持 CommonJS/AMD/<script>
 * 4. **全局变量** —— 通过 window.YDesignEditor 访问
 * 5. **适合 CDN/<script>** / 在线 playground / 无框架环境
 *
 * 参考：Polotno 的 polotno.bundle.js 就是这种风格
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    // Bundle 产物不需要 .d.ts（CDN 用不到类型）
  ],
  // 关键：定义浏览器环境变量（替换 process.env.NODE_ENV 等引用）
  // 某些依赖（mobx-state-tree 等）使用了 process.env，需要在这里定义
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    // 兼容性：某些库可能直接访问 process
    'globalThis.process': JSON.stringify({ env: { NODE_ENV: 'production' } }),
  },
  build: {
    target: 'es2020',
    outDir: 'dist',
    emptyOutDir: false, // 不清空 dist（保留 ESM 产物）
    sourcemap: false,
    minify: 'esbuild',
    lib: {
      entry: 'src/app.tsx',
      name: 'YDesignEditor', // 全局变量名（CDN 用）
      formats: ['umd'], // UMD 格式
      fileName: () => 'react-editor.bundle.js', // 输出文件名
      cssFileName: 'style', // CSS 文件名（会和 ESM 产物共用）
    },
    rollupOptions: {
      // 关键：Bundle 产物不 external 任何包，全部打进一个文件
      // 用户只需加载 react-editor.bundle.js，无需单独加载 React/mobx 等
      external: [],

      output: {
        // UMD 格式不需要 globals（因为所有依赖都已打包进 bundle）
        // 但如果用户想用自己的 React（高级用法），可以通过 globals 覆盖
        globals: {
          // 可选：如果用户想覆盖 bundle 内的 React，可以设置全局变量
          // 'react': 'React',
        },
      },
    },
  },
});
