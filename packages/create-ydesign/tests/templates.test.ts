import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '..');
const templates = [
  'template-react-editor-ts',
  'template-react-editor',
  'template-react-minimal-ts',
  'template-react-minimal',
  'template-react-photo-ts',
  'template-react-photo',
];

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full) : [full];
  });
}

const forbidden = [
  /mobx-state-tree/,
  /@ydesign\/core\/legacy/,
  /@ydesign\/react-editor\/style\.css/,
  /\b(?:historyHandler|objectsHandler|CanvasView)\b/,
  /import\s+createStore\s+from\s+['"]@ydesign\/react-editor\/model\/store['"]/,
  /\.saveAsImage\s*\(/,
  /\.toBlob\s*\(/,
  /\.addElement\s*\(/,
  /\.ensurePagesInitialized\s*\(/,
  /getToken\s*\(/,
];

it('六套模板均已切到 v2 依赖与接口，无 MST 或旧版 Handler 残留', () => {
  for (const name of templates) {
    const dir = path.join(root, name);
    const pkg = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
    expect(pkg.dependencies['mobx-state-tree']).toBeUndefined();
    expect(pkg.dependencies['@ydesign/react-editor']).toBe('latest');
    if (name.startsWith('template-react-editor')) {
      expect(pkg.dependencies['@ydesign/core']).toBe('latest');
    }

    const src = listFiles(path.join(dir, 'src'))
      .map(file => readFileSync(file, 'utf8'))
      .join('\n');
    expect(src).toContain("'@ydesign/react-editor/ui.css'");
    for (const pattern of forbidden) {
      expect(src, `${name} 命中旧写法 ${pattern}`).not.toMatch(pattern);
    }
  }
});

it('JS 与 TS 模板共享源码保持同步', () => {
  const shared = [
    ['template-react-editor-ts/src/project.ts', 'template-react-editor/src/project.ts'],
    ['template-react-editor-ts/src/utils/use-axios.ts', 'template-react-editor/src/utils/use-axios.ts'],
    ['template-react-editor-ts/src/topbar/topbar.tsx', 'template-react-editor/src/topbar/topbar.tsx'],
    ['template-react-editor-ts/src/topbar/download-button.tsx', 'template-react-editor/src/topbar/download-button.tsx'],
    ['template-react-editor-ts/src/topbar/create-design.tsx', 'template-react-editor/src/topbar/create-design.tsx'],
    ['template-react-minimal-ts/src/App.tsx', 'template-react-minimal/src/App.jsx'],
    ['template-react-photo-ts/src/App.tsx', 'template-react-photo/src/App.jsx'],
  ];
  for (const [tsPath, jsPath] of shared) {
    expect(readFileSync(path.join(root, jsPath), 'utf8')).toBe(readFileSync(path.join(root, tsPath), 'utf8'));
  }
});
