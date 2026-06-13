import { defineConfig } from 'tsup';

/**
 * 把 CLI 及其依赖（mri / prompts / picocolors）打包成单文件 ESM，
 * 这样用户 `npm create ydesign` 时无需安装一堆运行时依赖，启动更快。
 */
export default defineConfig({
  entry: ['src/index.ts'],
  outDir: 'dist',
  format: ['esm'],
  target: 'node20',
  platform: 'node',
  clean: true,
  minify: true,
  // 强制产物为 index.mjs，与 index.js bin 入口的 import 路径保持一致
  outExtension: () => ({ js: '.mjs' }),
  // mri / prompts / picocolors 默认会被 bundle 进产物
});
