import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// 从消费端测试真实的包导出、Canvas 和浏览器事件，不用 jsdom 模拟 Fabric。
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  optimizeDeps: { include: ['react/jsx-dev-runtime', 'react-dom/client', 'styled-components', 'mobx-react-lite'] },
  resolve: { dedupe: ['react', 'react-dom', 'mobx'] },
  test: {
    include: ['tests/**/*.browser.test.tsx'],
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      provider: playwright({ launchOptions: { channel: process.env.PLAYWRIGHT_CHANNEL } }),
      instances: [{ browser: 'chromium' }],
    },
  },
});
