# demo-button

第三方宿主页 Demo：验证 `button-v1.js` → iframe → `demo-iframe`（Studio）整条链路。

## 联调

开两个终端：

```bash
# 1) Studio（iframe 内容）
pnpm --filter demo-iframe dev
# http://localhost:5174/studio/

# 2) 宿主按钮页
pnpm --filter demo-button dev
# http://localhost:5175/
```

点击「打开编辑器」，弹窗应加载本地 Studio；完成后预览图出现在页面上。

## 脚本位置

本地文件在 **`public/button-v1.js`**（Vite 映射为 `/button-v1.js`）。  
上线时把同一份文件上传到 `https://static.yitu-design.com/button-v1.js`。

改脚本时请直接改 `apps/demo-button/public/button-v1.js`，并同步到仓库根 `button-v1.js` / `demo-iframe/public`（若仍在用）。


生产宿主页只需：

```html
<script src="https://static.yitu-design.com/button-v1.js"></script>
<script>
  window.createYdesignEditor({ key: 'YOUR_KEY', onPublish: ({ dataURL }) => {} });
</script>
```
