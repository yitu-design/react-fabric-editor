---
sidebar_position: 23
---

# 教程简介

让我们在 **5 分钟内快速认识 Docusaurus**。

## 快速开始

从**创建一个新站点**开始。

或者直接通过 **[docusaurus.new](https://docusaurus.new)** **立即体验 Docusaurus**。

### 你需要准备什么

- [Node.js](https://nodejs.org/en/download/) 20.0 或更高版本：
  - 安装 Node.js 时，建议将与依赖相关的复选框都勾选上。

## 生成一个新站点

使用 **classic 模板** 创建一个新的 Docusaurus 站点。

运行下面的命令后，classic 模板会自动添加到你的项目中：

```bash
npm init docusaurus@latest my-website classic
```

你可以在命令提示符、PowerShell、Terminal，或者任意代码编辑器内置终端里执行这条命令。

这条命令还会自动安装运行 Docusaurus 所需的全部依赖。

## 启动你的站点

运行开发服务器：

```bash
cd my-website
npm run start
```

`cd` 命令会切换当前工作目录。要操作刚刚创建好的 Docusaurus 站点，你需要先进入对应目录。

`npm run start` 会在本地构建站点并启动开发服务器，随后你就可以在 `http://localhost:3000/` 访问它。

打开 `docs/intro.md`（也就是当前这个页面）并修改几行内容：站点会**自动热更新**并立即展示你的改动。
