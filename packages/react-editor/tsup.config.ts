import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: [
      // 根级模块
      'src/app.tsx',
      'src/config.ts',
      'src/project.ts',
      // 各子模块主入口
      'src/model/store.ts',
      'src/topbar/topbar.tsx',
      'src/topbar/create-design.tsx',
      'src/toolbar/toolbar.tsx',
      'src/side-panel/side-panel.tsx',
      'src/canvas/workspace.tsx',
      // 工具 & hooks（聚合导出）
      'src/utils/index.ts',
      'src/utils/unit.ts',
      'src/utils/l10n.ts',
      // 需要单独导入的子模块
      'src/toolbar/zoom-buttons.tsx',
      'src/toolbar/download-button.tsx',
      'src/toolbar/ruler-button.tsx',
      'src/side-panel/index.ts',
    ],
    dts: true,
    splitting: true, // 保持代码分割，确保共享模块（如 Context）只有一份
    sourcemap: false,
    minify: true,
    clean: true,
    format: ['esm'],
    outDir: 'dist',
    ignoreWatch: ['**/node_modules/**', '**/dist/**'],
  },
]);
