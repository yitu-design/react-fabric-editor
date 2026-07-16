import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * demo 是消费方：
 * - 编辑器 UI：`import '@ydesign/react-editor/style.css'`（包内 Tailwind 已编译进 dist）
 * - 业务自定义组件（topbar 等）：本包 `@tailwindcss/vite` + `src/styles/globals.css` 单独编译
 */
export default defineConfig({
  base: '/studio/',
  plugins: [react(), tailwindcss()],
  /**
   * workspace 包走 dist 实时更新；若被 optimizeDeps 预打包进 .vite/deps，
   * 修改 ui-tokens/themes.js 等不会生效，需排除。
   */
  optimizeDeps: {
    exclude: [
      '@ydesign/ui-tokens',
      '@ydesign/ui-react',
      '@ydesign/react-editor',
      '@ydesign/core',
      '@ydesign/editor-store',
    ],
  },
  server: {
    host: '0.0.0.0',
    watch: {
      ignored: [
        '**/node_modules/**',
        '!**/packages/{ui-tokens,ui-react,core,editor-store,react-editor}/**',
      ],
    },
  },
});
