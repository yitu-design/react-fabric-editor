import { defineConfig } from 'tsup';

/**
 * 把 CLI 编译成 ESM 产物（dist/index.mjs）。
 *
 * 注意：mri / prompts / picocolors 这些运行时依赖保持 external，不打进 bundle。
 * 因为 prompts 内部使用 `require('readline')`，若被打进单文件 ESM 会触发
 * "Dynamic require of readline is not supported" 运行时错误。
 * 它们已声明为 package.json 的 dependencies，`npm create ydesign` 会自动安装，
 * 由 Node 以原生方式加载，require 正常工作。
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
  // 运行时依赖保持 external（tsup 默认也会 external 掉 dependencies，这里显式声明更稳妥）
  external: ['mri', 'prompts', 'picocolors'],
});
