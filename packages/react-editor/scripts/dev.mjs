/**
 * react-editor dev —— vite build --watch，并监听上游 ui-react / ui-tokens 的 dist CSS。
 *
 * ui-react 样式变更后若只跑 ui-react dev、不重建 react-editor，
 * dist/style.css 会保留旧快照；通过 REACT_EDITOR_WATCH_UPSTREAM 触发重打包。
 */
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const viteBin = resolve(root, 'node_modules/vite/bin/vite.js');
const child = spawn(process.execPath, [viteBin, 'build', '--watch'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, REACT_EDITOR_WATCH_UPSTREAM: '1' },
});

const cleanup = () => {
  try {
    child.kill('SIGTERM');
  } catch {
    /* ignore */
  }
};

process.on('SIGINT', () => {
  cleanup();
  process.exit(0);
});
process.on('SIGTERM', () => {
  cleanup();
  process.exit(0);
});

child.on('exit', code => process.exit(code ?? 0));
