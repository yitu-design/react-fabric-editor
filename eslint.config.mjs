import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores([
    '**/dist/**',
    '**/node_modules/**',
    '**/.turbo/**',
    '**/coverage/**',
    '**/.next/**',
    '**/.source/**',
    '**/next-env.d.ts',
    'polotno*/**',
    '@polotno/**',
    'packages/create-ydesign/template-*/**',
  ]),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    rules: {
      // 现有代码大量碰到 fabric 的动态类型和历史写法。先记为警告，避免一上来就把整仓 lint 打红。
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-unsafe-function-type': 'warn',
      '@typescript-eslint/no-non-null-asserted-optional-chain': 'warn',
      '@typescript-eslint/no-unnecessary-type-constraint': 'warn',
      '@typescript-eslint/no-this-alias': 'warn',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
      '@typescript-eslint/no-unused-expressions': 'warn',
      'no-case-declarations': 'warn',
      'no-async-promise-executor': 'warn',
      'prefer-const': 'warn',
      'no-empty': 'warn',
    },
  },
  {
    files: ['packages/create-ydesign/**/*.ts', '**/vite.config.ts'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['apps/**/*.{ts,tsx}', 'packages/react-editor/**/*.{ts,tsx}'],
    extends: [reactHooks.configs['recommended-latest']],
  },
  {
    files: ['apps/**/*.{ts,tsx}'],
    // Next.js 的页面需要同时导出 metadata、generateStaticParams 等
    ignores: ['apps/docs/**'],
    extends: [reactRefresh.configs.vite],
    rules: {
      'react-refresh/only-export-components': 'warn',
    },
  },
  prettier,
]);
