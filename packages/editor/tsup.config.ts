import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: ['src/**/*.ts', 'src/**/*.tsx'],
    dts: true,
    splitting: false,
    sourcemap: false,
    minify: false, // dev 时关闭压缩，加快构建
    clean: false, // watch 模式下不要 clean
    format: ['esm'],
    outDir: 'dist',
    ignoreWatch: ['**/node_modules/**', '**/dist/**'],
  },
]);
