/**
 * 脚手架通用工具函数
 *
 * 参照 create-vite 的实现，提供：
 * - 目录/文件名格式化与校验
 * - 文件递归拷贝
 * - 空目录判断与清空
 * - 包管理器探测
 */
import fs from 'node:fs';
import path from 'node:path';

/** 去除目标目录尾部斜杠并 trim */
export function formatTargetDir(targetDir: string | undefined): string | undefined {
  return targetDir?.trim().replace(/\/+$/g, '');
}

/** 拷贝单个文件或整个目录 */
export function copy(src: string, dest: string): void {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    copyDir(src, dest);
  } else {
    fs.copyFileSync(src, dest);
  }
}

/** 递归拷贝目录 */
export function copyDir(srcDir: string, destDir: string): void {
  fs.mkdirSync(destDir, { recursive: true });
  for (const file of fs.readdirSync(srcDir)) {
    const srcFile = path.resolve(srcDir, file);
    const destFile = path.resolve(destDir, file);
    copy(srcFile, destFile);
  }
}

/**
 * 校验是否是合法的 npm 包名
 * 复用 npm 官方的命名规则
 */
export function isValidPackageName(projectName: string): boolean {
  return /^(?:@[a-z0-9-*~][a-z0-9-*._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/.test(projectName);
}

/** 把任意目录名转换成合法的 npm 包名 */
export function toValidPackageName(projectName: string): string {
  return projectName
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/^[._]+/, '')
    .replace(/[^a-z\d\-~]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** 目录是否为空（忽略 .git） */
export function isEmpty(dirPath: string): boolean {
  const files = fs.readdirSync(dirPath);
  return files.length === 0 || (files.length === 1 && files[0] === '.git');
}

/** 清空目录内容（保留 .git） */
export function emptyDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    return;
  }
  for (const file of fs.readdirSync(dir)) {
    if (file === '.git') {
      continue;
    }
    fs.rmSync(path.resolve(dir, file), { recursive: true, force: true });
  }
}

export interface PkgInfo {
  name: string;
  version: string;
}

/** 从 npm_config_user_agent 解析出当前包管理器信息 */
export function pkgFromUserAgent(userAgent: string | undefined): PkgInfo | undefined {
  if (!userAgent) {
    return undefined;
  }
  const pkgSpec = userAgent.split(' ')[0];
  const pkgSpecArr = pkgSpec.split('/');
  return {
    name: pkgSpecArr[0],
    version: pkgSpecArr[1],
  };
}

/** 模板里某些文件需要重命名（npm 发布会忽略 .gitignore / .npmrc 等） */
const RENAME_FILES: Record<string, string | undefined> = {
  _gitignore: '.gitignore',
  _npmrc: '.npmrc',
  '_package.json': 'package.json',
};

export function getRenamedFileName(file: string): string {
  return RENAME_FILES[file] ?? file;
}
