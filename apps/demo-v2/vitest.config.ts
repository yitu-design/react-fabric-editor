import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// 从消费端测试真实的包导出、Canvas 和浏览器事件。默认用本机 Chrome；
// CI 可设 PLAYWRIGHT_CHANNEL=chromium 使用 playwright install 安装的版本。
export default defineConfig({
  plugins: [react()],
  // 提前声明全部依赖，避免冷启动时 Vite 中途重新打包并刷新页面
  optimizeDeps: {
    exclude: ['@ydesign/core', '@ydesign/react-editor'],
    include: [
      'react',
      'react-dom/client',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      ...['fabric', 'fabric/extensions', 'gradient-parser', 'colord', 'nanoid', 'lodash-es', 'hotkeys-js'].map(
        dep => `@ydesign/core > ${dep}`
      ),
    ],
  },
  resolve: { dedupe: ['react', 'react-dom', 'fabric'] },
  test: {
    include: ['tests/**/*.browser.test.{ts,tsx}'],
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      viewport: { width: 1440, height: 900 },
      provider: playwright({ launchOptions: { channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome' } }),
      instances: [{ browser: 'chromium' }],
    },
  },
});
