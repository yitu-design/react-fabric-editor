/**
 * @ydesign/editor-store — 框架无关的设计编辑器**通用** store 层
 *
 * 只包含和"画布编辑器"自身相关的通用能力：
 *   - Store：基于 mobx-state-tree 的应用状态树（选择、缩放、单位、字体、撤销重做接入等）
 *   - utils：被 Store 复用的纯工具（download / fonts / 字体解析等）
 *   - setNotify：注入宿主框架的 toast 实现
 *
 * **不包含**任何业务管理（自动保存策略、远程接口、URL 路由约定、对象存储上传等）——
 * 这些应由使用方（react-editor / vue-editor 自带的参考实现，或业务方自己）实现。
 *
 * React 侧通过 mobx-react-lite 接入，Vue 侧通过 mobx-vue-lite 接入。
 */

export * from './store';
