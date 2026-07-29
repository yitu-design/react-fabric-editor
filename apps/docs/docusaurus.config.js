// @ts-check
// `@type` JSDoc annotations allow editor autocompletion and type checking
// (when paired with `@ts-check`).
// There are various equivalent ways to declare your Docusaurus config.
// See: https://docusaurus.io/docs/api/docusaurus-config

import { themes as prismThemes } from 'prism-react-renderer';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'Ydesign',
  tagline: 'Customizable SDK for making your own canvas editor',

  favicon: 'img/favicon.svg',

  // Future flags, see https://docusaurus.io/docs/api/docusaurus-config#future
  future: {
    v4: true, // Improve compatibility with the upcoming Docusaurus v4
  },

  // 自定义域名 ydesign.dev 已绑定到 liaojunhao/open 仓库的 gh-pages 分支
  // CNAME 文件位于 static/CNAME（构建时自动拷贝到 build/CNAME）
  url: 'https://ydesign.dev',
  // 自定义域名独占根路径，不再需要 /open/ 前缀
  baseUrl: '/',

  // GitHub pages deployment config.
  // 源码在 yitu-design/react-fabric-editor，构建产物仍发布到 liaojunhao/open（gh-pages 分支）
  // 自定义域名仅替换访问入口，不影响部署目标仓库
  organizationName: 'liaojunhao', // 部署仓库所属的 GitHub 用户名
  projectName: 'open', // 部署仓库名
  deploymentBranch: 'gh-pages',
  onBrokenLinks: 'warn',
  trailingSlash: false, // 尾部加不加斜杠

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'zh-Hans',
    locales: ['zh-Hans', 'en'],
    localeConfigs: {
      'zh-Hans': {
        htmlLang: 'zh-CN',
        label: '简体中文',
      },
      en: {
        htmlLang: 'en-US',
        label: 'English',
      },
    },
  },

  themes: ['@docusaurus/theme-live-codeblock'],

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: './sidebars.js',
          // Please change this to your repo.
          // Remove this to remove the "edit this page" links.
          // editUrl: 'https://github.com/facebook/docusaurus/tree/main/packages/create-docusaurus/templates/shared/',
          sidebarCollapsed: true,
        },
        blog: {
          showReadingTime: true,
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
          },
          // Please change this to your repo.
          // Remove this to remove the "edit this page" links.
          // editUrl: 'https://github.com/facebook/docusaurus/tree/main/packages/create-docusaurus/templates/shared/',
          // Useful options to enforce blogging best practices
          onInlineTags: 'warn',
          onInlineAuthors: 'warn',
          onUntruncatedBlogPosts: 'warn',
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      // Replace with your project's social card
      image: 'img/docusaurus-social-card.jpg',
      liveCodeBlock: {
        // 预览在上方，方便直接点按钮；下方改配置即可热更新
        playgroundPosition: 'top',
      },
      colorMode: {
        respectPrefersColorScheme: true,
      },
      navbar: {
        title: '',
        logo: {
          alt: 'Ydesign Logo',
          src: 'img/logo-light.svg',
          srcDark: 'img/favicon.svg',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'tutorialSidebar',
            position: 'left',
            label: '文档',
          },
          { to: '/pricing', label: '订阅', position: 'left' },
          // { to: '/showcase', label: '案例展示', position: 'left' },
          { to: '/changelog', label: '更新日志', position: 'left' },
          { to: '/blog', label: '博客', position: 'left' },
          { href: 'https://yitu.featurebase.app/roadmap', label: '路线图', position: 'left' },

          {
            type: 'localeDropdown',
            position: 'right',
          },
          {
            href: 'https://yitu-design.com/',
            label: '平台',
            position: 'right',
          },
          {
            href: 'https://github.com/yitu-design',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: '资源',
            items: [
              {
                label: '快速开始',
                to: '/docs/overview',
              },
              {
                label: '路线图',
                href: 'https://yitu.featurebase.app/roadmap',
              },
              {
                label: '案例展示',
                to: '/showcase',
              },
              {
                label: '博客',
                to: '/blog',
              },
            ],
          },
          {
            title: '社区',
            items: [
              {
                label: 'GitHub Issues',
                href: 'https://github.com/yitu-design/react-fabric-editor/issues',
              },
              {
                label: 'Discussions',
                href: 'https://github.com/yitu-design/react-fabric-editor/discussions',
              },
            ],
          },
          {
            title: '团队',
            items: [
              {
                label: 'GitHub',
                href: 'https://github.com/yitu-design/react-fabric-editor',
              },
              {
                label: '更新日志',
                to: '/changelog',
              },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} Ydesign.`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
      },
    }),
};

export default config;
