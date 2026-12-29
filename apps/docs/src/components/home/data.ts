export interface BenefitItem {
  title: string;
  description: string;
  docHref: string;
}

export interface UseCaseItem {
  industry: string;
  title: string;
  problem: string;
  href: string;
  ctaLabel: string;
  external?: boolean;
  /** 预览视觉标识：优先用真实截图，未提供时用简洁画板示意图 */
  preview: 'studio' | 'poster' | 'listing' | 'idphoto' | 'print' | 'iframe';
}

export interface FeatureGroup {
  title: string;
  description: string;
  items: string[];
  href: string;
}

export const HERO_DATA = {
  eyebrow: '白标网页设计编辑器 SDK',
  title: 'YDesign',
  subtitle: '基于 Fabric.js 与 React，用文档模型、命令层和可组合 UI，在你的产品里快速嵌入 Canva 类画布编辑器。',
  primaryCta: { label: '进入文档', href: '/docs' },
  secondaryCta: { label: '在线演示', href: '/studio/' },
  cliCommand: 'pnpm create ydesign@latest',
};

export const BENEFITS: BenefitItem[] = [
  {
    title: '组件化拼装',
    description: '一个 createStore() 驱动 SidePanel、Toolbar、Workspace 与 PagesTimeline，按需拼装而非黑盒 iframe。',
    docHref: '/docs/integrations/react',
  },
  {
    title: '文档为唯一事实来源',
    description: '所有写入统一走 editor.commands，事务提交、撤销重做、自动保存钩子与多页历史天然一致。',
    docHref: '/docs/api/commands',
  },
  {
    title: '可裁剪 UI 与主题',
    description: '侧栏分区、工具栏槽位、明暗与主色主题、多语言文案均可按业务扩展或隐藏，支持移动端适配。',
    docHref: '/docs/interface/theme',
  },
  {
    title: '无头内核 @ydesign/core/headless',
    description: '纯文档模型、命令与插件不依赖 Fabric 或 React，适合自动化测试、服务端校验与自定义渲染器。',
    docHref: '/docs/api/store',
  },
  {
    title: '生产级多格式导出',
    description: '支持 JSON、PNG、JPEG、WebP 与 SVG；大图 PNG 支持分条导出与 inspectExport 尺寸预检。',
    docHref: '/docs/export-import/image',
  },
];

export const USE_CASES: UseCaseItem[] = [
  {
    industry: '白标 SaaS · 品牌工具',
    title: '白标品牌工作室',
    problem: '将编辑器直接嵌入你的后台或创作平台，统一主题色与字体库，让团队在站内完成日常物料修改。',
    href: '/studio/',
    ctaLabel: '打开演示',
    preview: 'studio',
  },
  {
    industry: '电商 · POD 定制',
    title: '商品海报与定制图',
    problem: '预设尺寸与模板，用户替换文案与图片后直接导出高分辨率位图，省去反复返工。',
    href: '/studio/?defaultSection=templates',
    ctaLabel: '打开演示',
    preview: 'poster',
  },
  {
    industry: '营销 · 房产物料',
    title: '多页房源与宣传单',
    problem: '利用多页时间轴与标准化 schema，一套设计稿管理封面、内页与多渠道宣传图。',
    href: '/studio/?defaultSection=photos',
    ctaLabel: '打开演示',
    preview: 'listing',
  },
  {
    industry: '图片工具 · 扩展分区',
    title: '证件照与图片编辑',
    problem: '通过自定义 SidePanel 分区接入证件照排版、裁剪、滤镜、蒙版与消除笔等垂直工作流。',
    href: '/studio/?defaultSection=upload',
    ctaLabel: '打开演示',
    preview: 'idphoto',
  },
  {
    industry: 'Web-to-Print · 印刷',
    title: '名片与印刷海报',
    problem: '支持 cm/mm/in 物理单位、DPI、标尺参考线与大图分条 PNG 导出，满足印刷输出精度。',
    href: '/studio/?defaultSection=size',
    ctaLabel: '打开演示',
    preview: 'print',
  },
  {
    industry: '低耦合集成 · 跨框架',
    title: '嵌入现有业务系统',
    problem: '不仅支持 React 原生集成，也可通过 iframe 通信或无框架方式接入 Vue / 老旧后台系统。',
    href: '/docs/integrations/iframe',
    ctaLabel: '查看集成文档',
    preview: 'iframe',
  },
];

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    title: '画布与视口',
    description: '流畅的缩放平移、标尺与智能参考线、选区悬浮 Tooltip 与右键菜单。',
    items: ['多页画板与缩略图条', '标尺 / 吸附参考线', '选区 Tooltip 与右键菜单', '锁定 / 组合 / 对齐分布'],
    href: '/docs/interface/workspace',
  },
  {
    title: '图文与图形编辑',
    description: '覆盖静态平面设计的核心元素与样式控制。',
    items: ['富文本局部样式与自定义字体', '图片裁剪、滤镜、描边与形状蒙版', '参数化图形与线条绘制', '纯色与线性/径向渐变背景'],
    href: '/docs/features',
  },
  {
    title: 'UI 扩展与主题',
    description: '模块化的 React 组件，轻松贴合你的设计系统。',
    items: ['自定义 SidePanel 分区', 'Toolbar 按元素类型与槽位定制', '实例级主题与明暗模式', '移动端底部抽屉与遮罩适配'],
    href: '/docs/side-panel/custom-section',
  },
  {
    title: '导入导出与数据格式',
    description: '面向长期维护的 v2 JSON Schema，方便存储、校验与二次开发。',
    items: ['Zod / JSON Schema（v2.1.0）', 'PNG / JPEG / WebP / SVG 导出', '大图分条导出与尺寸预检', '可选 @ydesign/psd-import'],
    href: '/docs/export-import',
  },
];
