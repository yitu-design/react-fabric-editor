# @ydesign/psd-import Changelog

## 0.1.2

### Patch Changes

- 文字层始终输出为可编辑的 `type: "text"`，按 `text.transform` 还原视觉字号与旋转；描边仅在 `strokeFlag` 启用时写入。

## 0.1.1

### Patch Changes

- 公开发布修正：确保包以 public 可见，并修正 Node ESM 相对路径扩展名。

## 0.1.0

### Minor Changes

- 首次公开发布：`psdToJson` 将 PSD 转为 `schemaVersion: "2.1.0"` 文档（`pages[].children`，`text` / `image`），返回前经 `@ydesign/schema` 校验。
- 文字层按 `text.transform` 缩放字号并保留旋转；浏览器有图层像素时优先栅格化，以贴近原稿效果。
- 图层组拍平。矢量形状、智能对象、调整层与图层效果尚未完整支持。

### Patch Changes

- Updated dependencies
  - @ydesign/schema@1.0.0
