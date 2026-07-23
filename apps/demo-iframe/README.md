# demo-iframe · Ydesign Studio

iframe 嵌入用的精简编辑器（部署目标：`https://yitu-design.com/studio`），由 [Ydesign Button](../demo-button) 宿主页以 iframe 加载。接入说明见 [文档](../../docs/docs/integrations/button.md)。

## 本地开发

```bash
# 仓库根目录
pnpm install
pnpm build:libs   # 或保持 react-editor 的 dev watch
pnpm --filter demo-iframe dev
```

- Studio：<http://localhost:5174/studio/>
- 宿主页联调见 [`demo-button`](../demo-button)（`:5175`，需同时起本服务）

## 构建与部署

```bash
pnpm --filter demo-iframe build
# dist 部署到 yitu-design.com 的 /studio/ 路径
```

`vite.config.ts` 已设置 `base: '/studio/'`。

## postMessage 协议

| 方向 | type | 说明 |
|------|------|------|
| studio → 宿主 | `studioReady` | 编辑器就绪，可注入 json / uploads |
| studio → 宿主 | `publish` | `{ dataURL, json }`，用户点完成 |
| studio → 宿主 | `change` | `{ json }`，画布变更（节流） |
| studio → 宿主 | `upload` | 需要宿主 `uploadFunc` 时 |
| 宿主 → studio | `jsonLoad` / `setUploads` / `setTranslations` / `uploadComplete` | 见 `button-v1.js` |

URL 查询参数：`KEY`、`width`、`height`、`sections`、`defaultSection`、`jsonUrl`、`publishLabel`。
