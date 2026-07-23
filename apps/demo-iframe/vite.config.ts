import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * iframe Studio：部署到 https://yitu-design.com/studio
 * 由 button-v1.js 以 iframe 弹窗加载。
 */
export default defineConfig({
  base: '/studio/',
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    exclude: ['@ydesign/react-editor', '@ydesign/core', '@ydesign/editor-store'],
  },
  server: {
    host: '0.0.0.0',
    port: 5174,
    watch: {
      ignored: ['**/node_modules/**', '!**/packages/{core,editor-store,react-editor}/**'],
    },
  },
});
