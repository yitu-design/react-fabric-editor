/**
 * create-ydesign
 *
 * 快速初始化基于 @ydesign/react-editor 的画布编辑器项目，
 * 整体交互/参数设计参照 create-vite。
 *
 * 用法：
 *   npm create ydesign@latest [目标目录] [-- --template <模板名>]
 *   pnpm create ydesign [目标目录] [--template <模板名>]
 *   yarn create ydesign [目标目录] [--template <模板名>]
 *
 * 支持参数：
 *   -t, --template <name>   指定模板（跳过交互选择）
 *       --overwrite         目标目录非空时直接覆盖
 *   -h, --help              显示帮助
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mri from 'mri';
import prompts from 'prompts';
import colors from 'picocolors';

import { copy, emptyDir, formatTargetDir, getRenamedFileName, isEmpty, isValidPackageName, pkgFromUserAgent, toValidPackageName } from './utils.js';

const { blue, cyan, green, magenta, red, reset, yellow, bold, dim } = colors;

// ==================== 模板定义 ====================

interface Template {
  /** 模板目录名（template-<name>） */
  name: string;
  /** 列表里展示的名称 */
  display: string;
  /** 一句话描述 */
  description: string;
  /** 列表里的着色函数 */
  color: (str: string) => string;
}

const TEMPLATES: Template[] = [
  {
    name: 'react-editor',
    display: 'react-editor',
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
    name: 'photo-editor',
    display: 'photo-editor',
    description: '图片编辑器模式（上传 / 图片 / 蒙版 / 滤镜）',
    color: magenta,
  },
];

const TEMPLATE_NAMES = TEMPLATES.map(t => t.name);
const DEFAULT_TARGET_DIR = 'ydesign-project';

// ==================== 参数解析 ====================

const argv = mri<{
  template?: string;
  overwrite?: boolean;
  help?: boolean;
}>(process.argv.slice(2), {
  alias: { t: 'template', h: 'help' },
  boolean: ['overwrite', 'help'],
  string: ['template'],
});

const cwd = process.cwd();

const helpMessage = `\
${bold('create-ydesign')} — 快速创建 YDesign 画布编辑器项目

${bold('用法')}
  npm create ydesign@latest [目标目录] [-- 选项]
  pnpm create ydesign [目标目录] [选项]
  yarn create ydesign [目标目录] [选项]

${bold('选项')}
  -t, --template NAME   指定模板：${TEMPLATE_NAMES.join(' | ')}
      --overwrite       目标目录非空时直接覆盖
  -h, --help            显示帮助信息

${bold('示例')}
  npm create ydesign@latest my-editor -- --template react-editor
  pnpm create ydesign my-editor -t minimal
`;

// ==================== 主流程 ====================

async function init() {
  if (argv.help) {
    console.log(helpMessage);
    return;
  }

  const argTargetDir = formatTargetDir(argv._[0]);
  const argTemplate = argv.template;
  const argOverwrite = argv.overwrite;

  let targetDir = argTargetDir || DEFAULT_TARGET_DIR;
  const getProjectName = () => (targetDir === '.' ? path.basename(path.resolve()) : targetDir);

  // 校验命令行指定的模板是否存在
  const templateIsValid = !!argTemplate && TEMPLATE_NAMES.includes(argTemplate);

  let result: prompts.Answers<'projectName' | 'overwrite' | 'packageName' | 'template'>;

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
          message: () =>
            (targetDir === '.' ? '当前目录' : `目标目录 "${targetDir}"`) + ` 非空，是否清空并继续？`,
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
          name: 'template',
          message: reset('选择一个模板：'),
          initial: 0,
          choices: TEMPLATES.map(t => ({
            title: t.color(t.display.padEnd(14)) + dim(t.description),
            value: t.name,
          })),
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

  const { overwrite, packageName, template } = result;

  const root = path.join(cwd, targetDir);

  // 处理目标目录
  if (overwrite === 'yes') {
    emptyDir(root);
  } else if (!fs.existsSync(root)) {
    fs.mkdirSync(root, { recursive: true });
  }

  const chosenTemplate = (template as string) || argTemplate || 'react-editor';

  console.log(`\n正在 ${cyan(root)} 中创建项目...`);

  // 定位模板目录（编译产物在 dist/ 下，模板在包根目录）
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const templateDir = path.resolve(__dirname, '..', `template-${chosenTemplate}`);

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

  // ==================== 完成提示 ====================
  const pkgInfo = pkgFromUserAgent(process.env.npm_config_user_agent);
  const pkgManager = pkgInfo ? pkgInfo.name : 'npm';

  const cdProjectName = path.relative(cwd, root);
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
