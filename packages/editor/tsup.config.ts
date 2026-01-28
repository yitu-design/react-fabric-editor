import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: ['src/**/*.ts', 'src/**/*.tsx'],
    dts: true,
    splitting: true, // 开启代码分割，共享模块只打包一次
    sourcemap: false,
    minify: false,
    clean: true,
    format: ['esm'],
    outDir: 'dist',
    ignoreWatch: ['**/node_modules/**', '**/dist/**'],
  },
]);
