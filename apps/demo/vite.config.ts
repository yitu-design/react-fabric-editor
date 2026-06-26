import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * demo 是消费方：样式只 import '@ydesign/react-editor/style.css'（走包 exports → dist/style.css）。
 * Tailwind 在 @ydesign/react-editor 构建时一并编译进 style.css，demo 无需安装 tailwindcss。
 *
 * monorepo 本地开发时配合 `pnpm dev:demo`：react-editor dev 会 watch 并重建 dist/style.css
 * （上游 ui-react / ui-tokens 的 style.css 变更通过 touch globals.css 触发），
 * 下方 server.watch 确保 Vite 能感知 workspace 包的 dist 变更并热更新
 * （含 core / editor-store，react-editor 以 external 方式引用它们）。
 */
export default defineConfig({
  base: '/studio/',
  plugins: [react()],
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
