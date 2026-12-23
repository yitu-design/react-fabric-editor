# @ydesign/psd-import Changelog

## Unreleased

### Minor Changes

- 输出改为 schemaVersion 2：`schemaVersion: "2.1.0"`、`pages[].children`、`type: "text"` / `type: "image"`。返回前用 `@ydesign/schema` 校验。不再输出旧 Fabric JSON、`workarea` 或 `activePageId`。

## 0.0.0

### Minor Changes

- Initial scaffold: `psdToJson` converts PSD bytes into Ydesign design JSON (text + raster layers). Beta — API may change.
