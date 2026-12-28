# YDesign 开发文档

基于 [Fumadocs](https://fumadocs.dev) 的中文开发文档站点，目录结构对齐 [Polotno Docs](https://polotno.com/docs/)。

## 本地启动

在仓库根目录：

```bash
pnpm install
pnpm --filter docs dev
```

打开 http://localhost:4000/docs 。

## 内容

文档源码在 `content/docs/`。只维护中文，不做多语言路由。
