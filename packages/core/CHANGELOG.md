# Changelog

## 0.4.1

### Patch Changes

- Migrate `@ydesign/react-editor` to built-in shadcn UI primitives and semantic CSS variables; remove `@ydesign/ui-react` and `@ydesign/ui-tokens` from the package graph. Add built-in theme system (`ThemeSwitcher`, 11 presets). Fix image crop state not resetting when switching pages in multi-page mode.

## 0.4.0

### Minor Changes

- Add multi-page editor support:
  - core: SceneHandler page switch / thumbnail; history init emits UI status
  - editor-store: pages APIs, DesignDocument load/export, draft thumbnails
  - react-editor: Pages timeline UI and history button sync on page change

## 0.3.1

### Patch Changes

- 77cfaaa: fix: 暗色模式实心主色按钮前景自动反色；Input.Search 支持 allowClear；ResizeHandler 销毁时正确清理 ResizeObserver 与节流回调；react-editor Project 中 MobX 状态变更统一包裹 runInAction

`@ydesign/core` 的全部公开变更记录。

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

> 完整跨包汇总见 [Ydesign · 更新日志](https://ydesign.com/changelog)。

## [Unreleased]

## [0.3.0] - 2026-06-22

> **包含一处 Breaking Change**：移除 `nanoid` 重导出。在 0.x 阶段含 breaking 时按惯例升 minor，提前给依赖此包的项目（如 `@ydesign/react-editor`）发出明确升级信号。请同步升级到 `@ydesign/react-editor@0.3.1` 或以上。

### Added

- 新增 `generateObjectId()`（`utils/id.ts`），封装画布对象 id 生成规则；上层业务可直接 `import { generateObjectId } from '@ydesign/core'`，不再依赖具体实现库

### Changed

- **`GuidelinesHandler`**：智能参考线重构为**两阶段触发**——靠近时先显示参考线（视觉提示），继续靠近才吸附目标。可通过 `setConfig({ showThreshold, snapThreshold })` 自定义阈值，避免"显示即吸附"的拖拽手感
- **`GuidelinesHandler`**：每个轴向只吸附"最近"的候选，修复多目标场景下吸附位置被互相覆盖造成的抖动
- 依赖：`fabric` 升级 `^6.7.1` → `^6.9.1`，吸收上游 `toDataURL` 写错 `contextTop`、文本宽度 `undefined + char`、`loadFromJSON` 多出 `objects` 属性等多个修复，并接收 `Text.ts` ReDoS（CWE-1333）安全补丁

### Refactored

- 重组 `src/common/`：`interfaces.ts` + `constants.ts` 合并为统一 barrel 出口，移除已废弃的 `src/interface/` 与 `src/constants/` 目录

### Removed

- **Breaking**：移除 `index.ts` 对 `nanoid` 的重导出。请将 `import { nanoid } from '@ydesign/core'` 改为 `import { generateObjectId } from '@ydesign/core'`

## [0.2.2] - 2026-06

### Changed

- `RulerHandler`：拖动参考线进入标尺区域时，鼠标光标自动切换为 `not-allowed` 禁止图标，清晰提示"松手即删除"；松手后自动恢复原光标

## [0.2.1] - 2026-05

### Added

- **`RulerHandler`**：注册为 `editor.rulerHandler`，提供**标尺 + 参考线**能力
  - 标尺刻度自适应缩放，原点对齐 workarea 左上角
  - 选中对象时标尺顶部 / 左侧出现蓝色高亮区段，两端显示精确坐标
  - 拖出 / 拖动 / 拖回标尺即删除的完整参考线交互
  - 参考线可延伸到 workarea 之外（绕过 `canvas.clipPath` 裁剪）
  - 命中检测覆写 `containsPoint`，按"鼠标到线 6px 内"判定，比 fabric 默认更稳
  - 自动置顶：图片 / 文字加入画布后参考线仍可被选中
  - 对持久化系统透明：不进 `store.objects`、不进历史栈、`excludeFromExport`

### Changed

- `ObjectsHandler`：`updateContextObjects` 自动过滤 `isGuideline` 对象，避免参考线触发自动保存
- `EventHandler`：`object:modified` 事件中跳过参考线，不写入 history

## [0.2.0] - 2026-04

### Added

- **`InpaintHandler`**：消除笔新增**橡皮擦**（eraser）模式，可在画布上"擦掉"已经涂抹的 mask 区域
- **`InpaintHandler`**：新增**撤销 / 重做**栈，每一笔（pointerdown → pointerup）作为一次快照
- **`InpaintHandler`**：新增 `inpaint:status` 事件，外部 UI 可订阅并驱动 undo/redo 按钮可用态
- **`InpaintHandler`**：新增 `replaceTargetImageSrc(url)`，AI 处理结果可直接替换目标图片，并自动清空 mask、重置历史栈

### Fixed

- `InpaintHandler` 圈选模式（lasso）拖动过程中不再实时填充蓝色覆盖层，改为只显示虚线轨迹，鼠标松开后才闭合并填充 mask —— 与 Photoshop / Figma 的套索一致

## [0.1.9] - 2026-03

### Added

- `InpaintHandler`：AI 消除笔支持**涂抹 / 框选 / 圈选**三种模式，可导出黑白 mask + 底图用于后端 AI 处理
- `ImageStrokeHandler`：图片描边支持虚线、外描边、内描边
- `HotkeyHandler`：快捷键绑定支持 `Ctrl` / `Command` 自动适配

### Changed

- 性能：画布 resize 时的重绘批处理，大幅减少抖动

## [0.1.x] - 早期版本

### Added

- 内置 Handler：`WorkareaHandler` / `ZoomHandler` / `ObjectsHandler` / `EventHandler` / `HotkeyHandler` / `LockHandler` / `LayerHandler` / `AlignmentHandler` / `RendererHandler` / `HistoryHandler` / `SceneHandler` / `ImageFiltersHandler` / `ImageCropHandler` / `GuidelinesHandler` / `ResizeHandler` / `ImageStrokeHandler` / `InpaintHandler`
- `Editor` 通过 `EventManager` 作为事件总线
- `CustomCanvas` 封装 Fabric `Canvas` 的初始化、销毁、尺寸同步
- 工具函数：`parser`、`generateObjectId` 导出

[Unreleased]: https://github.com/liaojunhao/react-fabric-editor/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/v0.3.0
[0.2.2]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/v0.2.2
[0.2.1]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/v0.2.1
[0.2.0]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/v0.2.0
[0.1.9]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/v0.1.9
[0.1.x]: https://github.com/liaojunhao/react-fabric-editor/releases
