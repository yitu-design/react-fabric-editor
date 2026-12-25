---
"@ydesign/core": minor
"@ydesign/react-editor": minor
---

修复修改元素属性时界面大范围重渲染、工具栏「更多」里的弹层立即关闭的问题。core 提交时只替换改动的元素及其所在页面，其余引用保持不变；`registerNormalizer` 的回调须替换元素，不能原地修改。react-editor 新增 `useActivePageValue`，移除 `react-overflow-list` 依赖。
