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

`jsonUrl`、`jsonLoad`、`publish` 和 `change` 使用同一种 `schemaVersion: "2.x.x"` 设计稿，包含所有页面的 `pages[].children`。`width`、`height` 只设置初始空白页；载入文档后以文档为准。宿主传入的 `jsonLoad` 优先于尚未完成的 `jsonUrl`。

| 方向 | type | 说明 |
|------|------|------|
| studio → 宿主 | `studioReady` | 编辑器就绪，可注入 json / uploads |
| studio → 宿主 | `publish` | `{ dataURL, json }`，当前页 PNG 和完整文档 |
| studio → 宿主 | `change` | `{ json }`，文档编辑或撤销/重做后防抖 400 ms |
| studio → 宿主 | `upload` | 需要宿主 `uploadFunc` 时 |
| 宿主 → studio | `jsonLoad` / `setUploads` / `setTranslations` / `uploadComplete` | 见 `button-v1.js` |

URL 查询参数：`KEY`、`width`、`height`、`sections`、`defaultSection`、`jsonUrl`、`publishLabel`。

自动保存通过 `store.on('change')` 订阅；初始化、文档载入、字体重排、选区、缩放和侧栏切换都不会触发保存。运行 `pnpm --filter demo-iframe test` 检查消息桥行为。
