# 发布流程

本仓库使用 [Changesets](https://github.com/changesets/changesets) 管理 monorepo 版本与 CHANGELOG。

## 包归属总览

| 包 | 路径 | 发布到 npm | 受 Changesets 管理 | 备注 |
|----|------|-----------|--------------------|------|
| `@ydesign/core` | `packages/core` | ✅ | ✅ | **核心发布包** |
| `@ydesign/react-editor` | `packages/react-editor` | ✅ | ✅ | **核心发布包** |
| `create-ydesign` | `packages/create-ydesign` | ✅ | ❌（在 `ignore` 中） | 脚手架，独立节奏，**手动发布**（见下文） |
| `@ydesign/vue-editor` | `packages/vue-editor` | ❌ | ❌ | `private: true`，规划中 |
| `demo` | `apps/demo` | ❌ | ❌ | 内部演示应用 |
| `docs` | `apps/docs` | ❌ | ❌ | 文档站，**用 `deploy.sh` 手动部署**（见下文） |

只有 **`@ydesign/core` + `@ydesign/react-editor`** 走 `pnpm release` 这条主流水线。其余包按各自方式独立处理。

## 日常工作流

### 1. 改完代码 → 写 changeset

每完成一个改动（PR / 功能 / bugfix）就写一份 changeset：

```bash
pnpm changeset
```

按交互选 **受影响的包** + **bump 类型**（major / minor / patch）+ **一句话描述**。

CLI 会在 `.changeset/<random-name>.md` 生成一个待发布单，**记得提交**。

> **0.x 阶段约定**：含 breaking 走 minor；新功能走 minor；纯修复走 patch。1.0+ 后严格按 SemVer。

### 2. 准备发布 → bump 版本

```bash
pnpm version
```

这一步会自动：

1. 读取 `.changeset/*.md`，按拓扑顺序计算每个包应该升到哪个版本
2. 更新所有受影响包的 `package.json#version`
3. 自动同步内部依赖范围：`react-editor` 的 `"@ydesign/core": "workspace:^"` 在发布瞬间会被替换为 `^<core 版本>`
4. 把 changeset 内容追加到各包 `CHANGELOG.md`
5. 删除已消费的 `.changeset/*.md`
6. 调用 `pnpm sync-changelog` 同步到 docs 中文汇总页（`apps/docs/src/pages/changelog.md`）
7. 重生成 lockfile（`pnpm install --lockfile-only`）

**仔细 review diff** 后提交：

```bash
git add -A
git commit -m "chore: version packages"
```

### 3. 发布到 npm

```bash
pnpm release
```

这一步会：

1. `turbo build` 全量构建
2. `changeset publish` 按拓扑顺序逐个 `npm publish`
3. 给每个发布的包打 git tag

最后推送：

```bash
git push --follow-tags
```

## 常见操作

| 场景 | 命令 |
|------|------|
| 查看待发布列表 | `pnpm changeset status` |
| 撤销一份 changeset | 删除 `.changeset/<name>.md` |
| 进入预发模式（beta / rc） | `pnpm changeset pre enter beta` |
| 退出预发模式 | `pnpm changeset pre exit` |
| 仅同步 docs（不 bump） | `pnpm sync-changelog` |

## 文档同步策略

| 数据源 | 同步方向 | 维护方式 |
|--------|---------|---------|
| `packages/core/CHANGELOG.md` | → `apps/docs/src/pages/changelog.md` | **唯一中文数据源**，由 `pnpm version` 自动同步 |
| `packages/react-editor/CHANGELOG.md` | → 同上 | 同上 |
| `apps/docs/i18n/en/.../changelog.md` | 无 | **人工翻译**——发布后请同步翻译 |

中文 changelog 的源头是单包 `CHANGELOG.md`；docs 中文汇总页是**派生产物**，请勿手动修改。

## 单独发布 `create-ydesign`（脚手架）

`create-ydesign` 不进 changesets 流程，按需手动发布：

```bash
cd packages/create-ydesign

# 1. 改版本号（手动 / 用 npm version 自动 bump）
npm version patch        # 0.0.3 → 0.0.4
# 或 npm version minor / major

# 2. 发布
npm publish

# 3. 提交并打 tag
cd ../..
git add packages/create-ydesign/package.json
git commit -m "release: create-ydesign@$(node -p "require('./packages/create-ydesign/package.json').version")"
git tag "create-ydesign@$(node -p "require('./packages/create-ydesign/package.json').version")"
git push --follow-tags
```

`prepublishOnly` 钩子已配置 `npm run build`，发布前会自动构建。

## 部署文档站（不走 npm）

```bash
cd apps/docs
./deploy.sh
```

会构建中英双语文档并推送到 `gh-pages` 分支。详见脚本注释。

## 应急处理

### 误发布 / 误 bump

```bash
# 1. 撤销本地 commit
git reset --hard HEAD~1

# 2. 如果已 publish 到 npm，且发布时间 < 72h，可 unpublish 重发：
npm unpublish @ydesign/<pkg>@<version>

# 3. 如果 > 72h，按 semver 直接发新版（向前修复）
```

### 包之间发布顺序错了

`changeset publish` 默认按依赖拓扑顺序，无需手动管理。如果手动 publish 时漏发了底层包：

- 上层包安装时会失败（`ENOTFOUND` 或版本不匹配）
- 立即补发底层即可，npm 不要求两个 publish 严格同步
