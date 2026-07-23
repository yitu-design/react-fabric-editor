import { defineConfig } from 'vite';

/** 宿主页 Demo：public/button-v1.js 会被 Vite 直接托管为 /button-v1.js */
export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 5175,
  },
});
