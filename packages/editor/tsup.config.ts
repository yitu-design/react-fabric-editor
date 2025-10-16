import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: ['src/**/*.ts', 'src/**/*.tsx'],
    dts: true,
    splitting: false,
    sourcemap: false,
    minify: true,
    clean: true,
    format: ['esm'],
    outDir: 'dist',
  },
]);
