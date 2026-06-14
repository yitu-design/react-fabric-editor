/**
 * create-ydesign
 *
 * 用于快速初始化「画布编辑器」项目的脚手架。
 * 它提供各种垂类场景的编辑器模板（如完整设计编辑器、最小编辑器、图片编辑器），
 * 每个场景都计划提供 React / Vue 两种框架版本，并区分 JavaScript / TypeScript 语言版本。
 *
 * 注意：目前仅 React 流程已打通；Vue 版本仍在开发中，选中后会给出提示并退出。
 *
 * 整体交互/参数设计参照 create-vite。
 *
 * 用法：
 *   npm create ydesign@latest [目标目录] [-- --template <模板名>]
 *   pnpm create ydesign [目标目录] [--template <模板名>]
 *   yarn create ydesign [目标目录] [--template <模板名>]
 *
 * 支持参数：
 *   -t, --template <name>   指定模板（跳过框架/语言/模板交互），如 react-editor-ts
 *       --overwrite         目标目录非空时直接覆盖
 *       --install           创建后自动安装依赖并启动（用 --no-install 关闭）
 *   -h, --help              显示帮助
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import mri from 'mri';
import prompts from 'prompts';
import colors from 'picocolors';

import { copy, emptyDir, formatTargetDir, getRenamedFileName, isEmpty, isValidPackageName, pkgFromUserAgent, toValidPackageName } from './utils.js';

const { blue, cyan, green, magenta, red, reset, yellow, bold, dim } = colors;

// ==================== 模板定义 ====================

type ColorFunc = (str: string) => string;

/** 语言版本（variant） */
interface Variant {
  /** 拼接到目录名的后缀：ts | js */
  name: string;
  /** 列表展示名 */
  display: string;
  color: ColorFunc;
}

/** 垂类场景模板（scenario） */
interface Scenario {
  /** 拼接到目录名的场景名：minimal | editor | photo */
  name: string;
  display: string;
  description: string;
  color: ColorFunc;
}

/** 框架（framework） */
interface Framework {
  /** react | vue */
  name: string;
  display: string;
  color: ColorFunc;
  /** 是否已实现，false 时仅提示「开发中」 */
  available: boolean;
  scenarios: Scenario[];
  variants: Variant[];
}

const VARIANTS: Variant[] = [
  { name: 'ts', display: 'TypeScript', color: blue },
  { name: 'js', display: 'JavaScript', color: yellow },
];

const REACT_SCENARIOS: Scenario[] = [
  {
    name: 'editor',
    display: 'editor',
    description: '完整设计编辑器（顶栏 + 侧边栏 + 工具栏 + 画布 + 多语言 + 主题）',
    color: blue,
  },
  {
    name: 'minimal',
    display: 'minimal',
    description: '最小可运行编辑器（仅工具栏 + 画布 + 缩放）',
    color: green,
  },
  {
    name: 'photo',
    display: 'photo',
    description: '图片编辑器（上传 / 图片 / 蒙版 / 滤镜）',
    color: magenta,
  },
];

const FRAMEWORKS: Framework[] = [
  {
    name: 'react',
    display: 'React',
    color: cyan,
    available: true,
    scenarios: REACT_SCENARIOS,
    variants: VARIANTS,
  },
  {
    name: 'vue',
    display: 'Vue',
    color: green,
    available: false,
    scenarios: [],
    variants: [],
  },
];

const DEFAULT_TARGET_DIR = 'ydesign-project';

/** 旧模板名 → 新目录名（向后兼容 0.0.2 之前的 --template 参数） */
const TEMPLATE_ALIASES: Record<string, string> = {
  'react-editor': 'react-editor-ts',
  minimal: 'react-minimal-ts',
  'photo-editor': 'react-photo-ts',
};

/** 所有合法的模板目录 key（不含 template- 前缀）。JS 版不带 -js 后缀，与 create-vite 一致 */
function allTemplateKeys(): string[] {
  const keys: string[] = [];
  for (const f of FRAMEWORKS) {
    if (!f.available) continue;
    for (const s of f.scenarios) {
      for (const v of f.variants) {
        keys.push(buildTemplateKey(f.name, s.name, v.name));
      }
    }
  }
  return keys;
}

/** 拼接模板目录 key：JS 不带后缀，TS 才带 -ts */
function buildTemplateKey(framework: string, scenario: string, variant: string): string {
  const base = `${framework}-${scenario}`;
  return variant === 'js' ? base : `${base}-${variant}`;
}

// ==================== 参数解析 ====================

const argv = mri<{
  template?: string;
  overwrite?: boolean;
  install?: boolean;
  help?: boolean;
}>(process.argv.slice(2), {
  alias: { t: 'template', h: 'help' },
  boolean: ['overwrite', 'help', 'install'],
  string: ['template'],
});

const cwd = process.cwd();

const helpMessage = `\
${bold('create-ydesign')} — 快速创建画布编辑器项目

${bold('用法')}
  npm create ydesign@latest [目标目录] [-- 选项]
  pnpm create ydesign [目标目录] [选项]
  yarn create ydesign [目标目录] [选项]

${bold('选项')}
  -t, --template NAME   指定模板（跳过交互），格式为 <框架>-<场景>-<语言>
      --overwrite       目标目录非空时直接覆盖
      --install         创建后自动安装依赖并启动（--no-install 关闭）
  -h, --help            显示帮助信息

${bold('可用模板')}
  ${allTemplateKeys().join('\n  ')}

${bold('示例')}
  npm create ydesign@latest my-editor -- --template react-editor-ts
  pnpm create ydesign my-editor -t react-minimal
`;

// ==================== 工具：执行子命令 ====================

/** 在指定目录执行命令，stdio 直通到当前终端 */
function runCommand(command: string, args: string[], cwd: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    child.on('exit', code => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${args.join(' ')} 异常退出（code ${code}）`));
      }
    });
  });
}

// ==================== 主流程 ====================

async function init() {
  if (argv.help) {
    console.log(helpMessage);
    return;
  }

  const argTargetDir = formatTargetDir(argv._[0]);
  let argTemplate = argv.template;
  if (argTemplate && TEMPLATE_ALIASES[argTemplate]) {
    argTemplate = TEMPLATE_ALIASES[argTemplate];
  }
  const argOverwrite = argv.overwrite;

  let targetDir = argTargetDir || DEFAULT_TARGET_DIR;
  const getProjectName = () => (targetDir === '.' ? path.basename(path.resolve()) : targetDir);

  // 校验命令行指定的模板是否合法
  const templateIsValid = !!argTemplate && allTemplateKeys().includes(argTemplate);
  if (argTemplate && !templateIsValid) {
    console.log(red(`✖ 未知模板 "${argv.template}"。可选：\n  ${allTemplateKeys().join('\n  ')}`));
    return;
  }

  // 当前包管理器（npm / yarn / pnpm）
  const pkgInfo = pkgFromUserAgent(process.env.npm_config_user_agent);
  const pkgManager = pkgInfo ? pkgInfo.name : 'npm';

  // 记录交互过程中选中的框架（供后续 prompt 的条件判断）
  let chosenFramework: Framework | undefined;

  let result: prompts.Answers<'projectName' | 'overwrite' | 'packageName' | 'framework' | 'variant' | 'scenario' | 'install'>;

  prompts.override({
    overwrite: argOverwrite || undefined,
  });

  try {
    result = await prompts(
      [
        {
          type: argTargetDir ? null : 'text',
          name: 'projectName',
          message: reset('项目名称：'),
          initial: DEFAULT_TARGET_DIR,
          onState: state => {
            targetDir = formatTargetDir(state.value) || DEFAULT_TARGET_DIR;
          },
        },
        {
          type: () => (!fs.existsSync(targetDir) || isEmpty(targetDir) ? null : 'select'),
          name: 'overwrite',
          message: () => (targetDir === '.' ? '当前目录' : `目标目录 "${targetDir}"`) + ` 非空，是否清空并继续？`,
          initial: 0,
          choices: [
            { title: '取消操作', value: 'no' },
            { title: '清空目录后继续', value: 'yes' },
            { title: '忽略文件直接继续', value: 'ignore' },
          ],
        },
        {
          type: (_, { overwrite }: { overwrite?: string }) => {
            if (overwrite === 'no') {
              throw new Error(red('✖') + ' 已取消操作');
            }
            return null;
          },
          name: 'overwriteChecker',
        },
        {
          type: () => (isValidPackageName(getProjectName()) ? null : 'text'),
          name: 'packageName',
          message: reset('包名称（package name）：'),
          initial: () => toValidPackageName(getProjectName()),
          validate: dir => isValidPackageName(dir) || '不是合法的 package.json name',
        },
        {
          type: templateIsValid ? null : 'select',
          name: 'framework',
          message: reset('选择一个框架（Select a framework）：'),
          initial: 0,
          choices: FRAMEWORKS.map(f => ({
            title: f.color(f.display) + (f.available ? '' : dim('  （开发中）')),
            value: f,
          })),
          onState: state => {
            chosenFramework = state.value as Framework;
          },
        },
        {
          type: () => (!templateIsValid && chosenFramework?.available ? 'select' : null),
          name: 'variant',
          message: reset('选择语言版本（Select a variant）：'),
          initial: 0,
          choices: () => (chosenFramework?.variants ?? VARIANTS).map(v => ({
            title: v.color(v.display),
            value: v.name,
          })),
        },
        {
          type: () => (!templateIsValid && chosenFramework?.available ? 'select' : null),
          name: 'scenario',
          message: reset('选择一个模板（Select a template）：'),
          initial: 0,
          choices: () =>
            (chosenFramework?.scenarios ?? []).map(s => ({
              title: s.color(s.display.padEnd(10)) + dim(s.description),
              value: s.name,
            })),
        },
        {
          type: () => {
            if (argv.install !== undefined) return null; // CLI 已指定
            if (!templateIsValid && chosenFramework && !chosenFramework.available) return null; // Vue 开发中，不问
            return 'confirm';
          },
          name: 'install',
          message: () => reset(`使用 ${pkgManager} 安装依赖并立即启动？(Install with ${pkgManager} and start now?)`),
          initial: true,
        },
      ],
      {
        onCancel: () => {
          throw new Error(red('✖') + ' 已取消操作');
        },
      },
    );
  } catch (cancelled: any) {
    console.log(cancelled.message);
    return;
  }

  const { overwrite, packageName, framework, scenario, variant, install } = result;

  // 选了尚未实现的框架（Vue）：提示开发中并退出
  const selectedFramework = framework as Framework | undefined;
  if (!templateIsValid && selectedFramework && !selectedFramework.available) {
    console.log();
    console.log(yellow(`🚧 ${selectedFramework.display} 版本正在开发中，敬请期待！`));
    console.log(dim('   目前可用：React（JavaScript / TypeScript）'));
    console.log();
    return;
  }

  // 拼出最终模板目录 key
  const templateKey = templateIsValid
    ? (argTemplate as string)
    : buildTemplateKey(selectedFramework!.name, scenario as string, variant as string);

  const root = path.join(cwd, targetDir);

  // 处理目标目录
  if (overwrite === 'yes') {
    emptyDir(root);
  } else if (!fs.existsSync(root)) {
    fs.mkdirSync(root, { recursive: true });
  }

  console.log(`\n正在 ${cyan(root)} 中创建项目...`);

  // 定位模板目录（编译产物在 dist/ 下，模板在包根目录）
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const templateDir = path.resolve(__dirname, '..', `template-${templateKey}`);

  if (!fs.existsSync(templateDir)) {
    console.error(red(`✖ 找不到模板目录：${templateDir}`));
    process.exit(1);
  }

  // 写文件：拷贝模板，重命名特殊文件，覆盖 package.json 的 name
  const write = (file: string, content?: string) => {
    const targetPath = path.join(root, getRenamedFileName(file));
    if (content !== undefined) {
      fs.writeFileSync(targetPath, content);
    } else {
      copy(path.join(templateDir, file), targetPath);
    }
  };

  const files = fs.readdirSync(templateDir);
  for (const file of files.filter(f => f !== 'package.json')) {
    write(file);
  }

  // 改写 package.json 的 name 字段
  const pkgPath = path.join(templateDir, 'package.json');
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    pkg.name = packageName || getProjectName();
    write('package.json', JSON.stringify(pkg, null, 2) + '\n');
  }

  // ==================== 安装 & 启动 / 完成提示 ====================
  const cdProjectName = path.relative(cwd, root);
  const shouldInstall = argv.install !== undefined ? argv.install : Boolean(install);

  if (shouldInstall) {
    // 自动安装依赖并启动开发服务器（用当前包管理器）
    const installArgs = pkgManager === 'yarn' ? [] : ['install'];
    const devArgs = pkgManager === 'npm' ? ['run', 'dev'] : ['dev'];

    console.log(`\n${cyan('使用')} ${bold(pkgManager)} ${cyan('安装依赖...')}\n`);
    await runCommand(pkgManager, installArgs, root);

    console.log(`\n${cyan('启动开发服务器...')}\n`);
    await runCommand(pkgManager, devArgs, root);
    return;
  }

  // 不自动安装：打印接下来的命令
  console.log(`\n${green('✔')} 项目创建完成！接下来：\n`);
  if (root !== cwd) {
    console.log(yellow(`  cd ${cdProjectName.includes(' ') ? `"${cdProjectName}"` : cdProjectName}`));
  }
  switch (pkgManager) {
    case 'yarn':
      console.log(yellow('  yarn'));
      console.log(yellow('  yarn dev'));
      break;
    default:
      console.log(yellow(`  ${pkgManager} install`));
      console.log(yellow(`  ${pkgManager} run dev`));
      break;
  }
  console.log();
}

init().catch(e => {
  console.error(e);
  process.exit(1);
});
