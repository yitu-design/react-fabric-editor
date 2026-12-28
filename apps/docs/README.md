# YDesign 开发文档站

基于 [Fumadocs](https://fumadocs.dev) 的中文开发文档。生产环境静态导出后与 demo（`/studio/`）一起部署到 GitHub Pages，自定义域名为 `https://ydesign.dev`。

## 本地开发

```bash
pnpm --filter docs dev
```

默认端口 `4000`。

## 静态构建

```bash
pnpm --filter docs build
```

产物在 `apps/docs/out/`。合并站点的流程见仓库根目录 `.github/workflows/pages.yml`。
