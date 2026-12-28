# create-ydesign

## 0.2.1

### Patch Changes

- 修复 `react-minimal-ts`、`react-photo-ts` 模板缺少 `@types/node` 导致构建失败；编辑器模板不再因保存状态变化重渲染整个界面。
- 完整版模板默认 Logo 改为内联 SVG，不再依赖外部图片链接；全部模板补充内联 favicon，消除打开时的 `/favicon.ico` 404。

## 0.2.0

### Minor Changes

- Migrate `@ydesign/react-editor` to built-in shadcn UI primitives and semantic CSS variables; remove `@ydesign/ui-react` and `@ydesign/ui-tokens` from the package graph. Add built-in theme system (`ThemeSwitcher`, 11 presets). Fix image crop state not resetting when switching pages in multi-page mode.
