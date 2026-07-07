# Monorepo 维护与发布手册

本文档涵盖 `react-fabric-editor` monorepo 的**完整维护流程**：日常开发、版本管理、发布到 npm、文档部署、依赖升级、应急处理。

## 目录

- [一、项目全景](#一项目全景)
- [二、一次性配置](#二一次性配置)
- [三、日常开发流程](#三日常开发流程)
- [四、发布流程](#四发布流程)
  - [4.1 主流水线（npm 发布包）](#41-主流水线npm-发布包)
  - [4.1.1 只发部分包（如 ui-react）](#411-只发部分包如-ui-react)
  - [4.2 脚手架 `create-ydesign`（独立发布）](#42-脚手架-create-ydesign独立发布)
  - [4.3 文档站 `apps/docs`（手动部署）](#43-文档站-appsdocs手动部署)
- [五、依赖维护](#五依赖维护)
- [六、速查表](#六速查表)
- [七、应急处理](#七应急处理)

---

## 一、项目全景

### 1.1 架构图

```
react-fabric-editor (monorepo, pnpm + turbo)
│
├── packages/
│   ├── ui-tokens/        ← @ydesign/ui-tokens     （npm，Changesets 管）
│   ├── ui-react/         ← @ydesign/ui-react      （npm，Changesets 管）
│   ├── core/             ← @ydesign/core          （npm，Changesets 管）
│   ├── editor-store/     ← @ydesign/editor-store  （npm，Changesets 管）
│   ├── react-editor/     ← @ydesign/react-editor  （npm，Changesets 管）
│   ├── create-ydesign/   ← create-ydesign         （npm，独立手动发布）
│   └── vue-editor/       ← @ydesign/vue-editor    （private，规划中）
│
└── apps/
    ├── demo/             ← demo                   （private，仅本地开发）
    └── docs/             ← docs                   （private，deploy.sh 推 gh-pages）
```

### 1.2 包归属与发布渠道

| 包 | 路径 | 发布到 npm | Changesets 管理 | 发布方式 |
|----|------|:---:|:---:|------|
| `@ydesign/ui-tokens` | `packages/ui-tokens` | ✅ | ✅ | `pnpm release` |
| `@ydesign/ui-react` | `packages/ui-react` | ✅ | ✅ | `pnpm release` |
| `@ydesign/core` | `packages/core` | ✅ | ✅ | `pnpm release` |
| `@ydesign/editor-store` | `packages/editor-store` | ✅ | ✅ | `pnpm release` |
| `@ydesign/react-editor` | `packages/react-editor` | ✅ | ✅ | `pnpm release` |
| `create-ydesign` | `packages/create-ydesign` | ✅ | ❌（在 `ignore` 中） | 手动 `npm publish` |
| `@ydesign/vue-editor` | `packages/vue-editor` | ❌ | ❌ | `private: true` |
| `demo` | `apps/demo` | ❌ | ❌ | `private: true` |
| `docs` | `apps/docs` | ❌ | ❌ | `apps/docs/deploy.sh` |

### 1.3 包之间的依赖关系

```
@ydesign/ui-tokens
       ↑
@ydesign/ui-react ─────────────────────────────┐
       ↑                                       │
@ydesign/core ──> @ydesign/editor-store ───────┼──> @ydesign/react-editor
                                               │
demo ──depends on──> @ydesign/react-editor ───┘
docs                 (无 npm 依赖关系，独立内容站)
create-ydesign       (独立 CLI，模板内引用 @ydesign/react-editor)
```

发布主流水线时（`pnpm release`），Changesets 会按依赖拓扑顺序发布，并把 `workspace:^` 替换成具体版本（如 `^0.1.2`）。`pnpm build:libs` 会通过 turbo 的 `dependsOn: ["^build"]` 自动先构建上游包。

---

## 二、一次性配置

只在新机器或新协作者首次接入时做。

### 2.1 安装环境

```bash
# Node 20+, pnpm 10+
node -v   # >= 20
pnpm -v   # >= 10

# 仓库克隆 + 安装依赖
git clone git@github.com:liaojunhao/react-fabric-editor.git
cd react-fabric-editor
pnpm install
```

### 2.2 配置 npm 发布权限（仅维护者）

只有需要执行 `pnpm release` 的人需要配置。

#### Step 1. 在 npmjs.com 生成 Granular Access Token

打开 [https://www.npmjs.com/settings/~/tokens](https://www.npmjs.com/settings/~/tokens) → **Generate New Token** → **Granular Access Token**：

| 字段 | 填 / 选 |
|------|---------|
| Token name | `<machine>-publish-<year>` |
| Expiration | 90 天（到期再 rotate） |
| **☑ Bypass two-factor authentication (2FA)** | **必须勾选** |
| Allowed Packages and Scopes | 选 `Only select packages and scopes` → 添加 scope `@ydesign`（或逐个添加：`@ydesign/ui-tokens`、`@ydesign/ui-react`、`@ydesign/core`、`@ydesign/editor-store`、`@ydesign/react-editor`）及 `create-ydesign` |
| Permissions | **Read and write** |

> **关键点**：必须勾选 "Bypass 2FA"，否则每次 `npm publish` 都会卡在 OTP 输入。

#### Step 2. 写入本地 `~/.npmrc`

```bash
echo "//registry.npmjs.org/:_authToken=npm_粘贴你的token" > ~/.npmrc
```

验证：

```bash
npm whoami    # 应显示你的 npm 用户名
```

#### Step 3. 安全注意事项

- ⚠️ **token 等同于密码**，不要 commit 进 git、不要发到聊天
- token 90 天到期，到期前去 [tokens 页面](https://www.npmjs.com/settings/~/tokens) rotate
- 如果泄露，立即点 **Revoke** 删除，再生成新 token

---

## 三、日常开发流程

### 3.1 写代码 → 提交 changeset

每完成一个改动（功能 / bugfix / 重构）：

```bash
# 1. 改代码
# 2. 写 changeset（描述这次改了什么）
pnpm changeset

# CLI 会问：
#   - 改动了哪些包？
#   - 每个包升级到 patch / minor / major？
#   - 一句话描述

# 3. commit 时把 .changeset/*.md 一起带上
git add -A
git commit -m "feat(core): support multi-select guidelines"
git push
```

### 3.2 何时需要写 changeset，何时不需要

| 改动类型 | 是否写 changeset |
|---------|:---:|
| 修了 npm 发布包的 bug / 加新功能 / 改 API | ✅ 写 |
| 改了发布包的内部实现（不影响 API） | ✅ 写（标 patch） |
| 改 `apps/demo` / `apps/docs` 的代码 | ❌ 不写（不发布） |
| 改 README / RELEASING / 注释 / CI 配置 | ❌ 不写 |
| 改 `packages/vue-editor`（private） | ❌ 不写 |
| 升级 fabric / react 等运行时依赖 | ✅ 写（影响产物） |
| 升级 typescript / vite 等构建工具 | ❌ 通常不写 |

> **不确定时**：宁可写。`changeset --empty` 也是合法选项，可以记录"这次提交涉及包但无需 bump"。

### 3.3 changeset 中 bump 类型选择（0.x 阶段）

| 改动 | 选 |
|------|-----|
| 修 bug、行为修正、内部重构 | **patch**（0.3.0 → 0.3.1） |
| 加新方法 / 组件 / 选项 | **minor**（0.3.0 → 0.4.0） |
| 改 / 删已存在的公开 API | **minor**（0.x 阶段惯例） |
| breaking change 集合（v1.0 之前的最后一波） | **major**（极少用） |

> 1.0+ 后严格遵循 [SemVer](https://semver.org/lang/zh-CN/)：breaking → major。

### 3.4 一次改了多个包

比如同时改了 core 和 react-editor：

```bash
pnpm changeset
# 包: 同时勾选 @ydesign/core + @ydesign/react-editor
# bump: 都选 minor
# summary: 一句话说明两个包的改动联动
```

会生成一份 changeset，但同时记录两个包的 bump，`pnpm version` 时一次性 bump 两个。

---

## 四、发布流程

按工件类型分三种：

### 4.1 主流水线（npm 发布包）

发布所有 Changesets 管理的包：`@ydesign/ui-tokens`、`@ydesign/ui-react`、`@ydesign/core`、`@ydesign/editor-store`、`@ydesign/react-editor`。

> **注意**：`pnpm release` 只会发布本次 `pnpm version` 后有版本 bump 的包。如果 changeset 里只勾选了 `@ydesign/ui-react`，就只会发这一个包，其余包不受影响。

#### 标准流程

```bash
# 1. 准备发布 → 自动 bump 版本号 + 改 CHANGELOG + 同步 docs + 重生成 lockfile
pnpm version

# 2. 仔细 review diff
git diff
git status

# 3. commit 版本变更
git add -A
git commit -m "chore: version packages"

# 4. 发布到 npm + 自动打 git tag
pnpm release

# 5. 推送代码和 tag
git push --follow-tags
```

#### `pnpm version` 在做什么

1. 读取 `.changeset/*.md`，按 changeset 计算每个包应该升到哪个版本
2. 更新所有受影响包的 `package.json#version`
3. 自动同步内部依赖范围：`react-editor` 的 `"@ydesign/core": "workspace:^"` 在发布时被替换为 `^<core 版本>`
4. 把 changeset 内容追加到各包 `CHANGELOG.md`
5. 删除已消费的 `.changeset/*.md`
6. 调用 `pnpm sync-changelog`，把单包 CHANGELOG 同步到 `apps/docs/src/pages/changelog.md`
7. 重生成 lockfile（`pnpm install --lockfile-only`）

#### `pnpm release` 在做什么

1. `pnpm build:libs`：用 turbo 构建全部 npm 发布包（`ui-tokens` → `ui-react` / `core` → `editor-store` → `react-editor`，按依赖拓扑自动排序；demo / docs / create-ydesign 不参与）
2. `changeset publish`：按拓扑顺序，仅对本次有版本 bump 的包执行 `npm publish`
3. 给每个发布的包打 git tag

#### 4.1.1 只发部分包（如 ui-react）

只改了 `@ydesign/ui-react`（例如给 `Input.Search` 加 `allowClear`）时：

```bash
# 1. 写 changeset（只勾选 @ydesign/ui-react → patch）
pnpm changeset

# 2. bump 版本 + 更新 CHANGELOG
pnpm version

# 3. review diff 后 commit
git add -A
git commit -m "chore: version packages"

# 4. 发布（build:libs 会构建 ui-tokens + ui-react 等全部发布包，但 publish 只发有 bump 的）
pnpm release

# 5. 推送
git push --follow-tags
```

如果下游包（如 `react-editor`）需要同步依赖新版本，在同一次 `pnpm changeset` 里一并勾选即可。

若只想本地验证构建、不发布：

```bash
pnpm build:libs
pnpm --filter @ydesign/ui-react typecheck
```

### 4.2 脚手架 `create-ydesign`（独立发布）

`create-ydesign` 不在 Changesets 流程中，按需独立发布：

```bash
cd packages/create-ydesign

# 1. 改版本号
npm version patch        # 0.0.3 → 0.0.4

# 2. 发布（prepublishOnly 会自动跑 npm run build）
npm publish

# 3. 提交并打 tag
cd ../..
git add packages/create-ydesign/package.json
git commit -m "release: create-ydesign@$(node -p "require('./packages/create-ydesign/package.json').version")"
git tag "create-ydesign@$(node -p "require('./packages/create-ydesign/package.json').version")"
git push --follow-tags
```

### 4.3 文档站 `apps/docs`（手动部署）

```bash
cd apps/docs
./deploy.sh
```

脚本会：

1. `pnpm build` 构建中英双语文档（产物在 `apps/docs/build/`）
2. 推送到 `https://github.com/liaojunhao/open` 仓库的 `gh-pages` 分支
3. 部署到自定义域名 [https://ydesign.dev](https://ydesign.dev)（CNAME 由 `apps/docs/static/CNAME` 维护）

> 部署时会要求输入 GitHub 用户名和 PAT（Personal Access Token）。

---

## 五、依赖维护

### 5.1 升级运行时依赖（如 `fabric`）

```bash
# 1. 升级
pnpm --filter @ydesign/core up fabric@^6.9.1

# 2. 验证构建 + typecheck
pnpm build:libs
pnpm --filter @ydesign/react-editor typecheck

# 3. 写 changeset 记录
pnpm changeset
# 选 @ydesign/core → patch（如果是 fabric 自身 patch）或 minor（fabric minor）
# summary: "fabric ^6.7.1 → ^6.9.1, 吸收 ... 修复"
```

### 5.2 升级开发工具（如 `typescript`、`vite`）

```bash
# 全仓库统一升级（推荐）
pnpm up -r typescript

# 或某个 workspace
pnpm --filter @ydesign/core up typescript
```

通常不写 changeset（不影响 npm 用户）。

### 5.3 lockfile 维护

```bash
# 看哪些包有锁文件冲突 / 不一致
pnpm install --frozen-lockfile

# 强制重生成
rm pnpm-lock.yaml
pnpm install
```

`pnpm version` 会自动跑 `pnpm install --lockfile-only`，所以发布流程中无需手动维护 lockfile。

---

## 六、速查表

### 6.1 命令速查

| 任务 | 命令 |
|------|------|
| 安装依赖 | `pnpm install` |
| 全量本地开发（turbo dev） | `pnpm dev` |
| 全量构建 | `pnpm build` |
| 仅构建发布包 | `pnpm build:libs` |
| 跑文档 dev server | `pnpm --filter docs dev` |
| 跑 demo dev server | `pnpm --filter demo dev` |
| 写 changeset | `pnpm changeset` |
| 看待发布 | `pnpm changeset status` |
| 准备发布 | `pnpm version` |
| 发布到 npm | `pnpm release` |
| 仅同步 docs（不 bump） | `pnpm sync-changelog` |
| 单独构建 ui-react | `pnpm --filter @ydesign/ui-react build` |
| 单独发布 ui-react（不推荐，优先走 changeset） | `pnpm build:libs && pnpm --filter @ydesign/ui-react publish` |
| 单独发 create-ydesign | `cd packages/create-ydesign && npm version patch && npm publish` |
| 部署文档 | `cd apps/docs && ./deploy.sh` |

### 6.2 文件速查

| 文件 | 作用 |
|------|------|
| `.changeset/config.json` | Changesets 配置 |
| `.changeset/*.md` | 待发布的变更说明（每个 PR / 改动一个） |
| `packages/*/CHANGELOG.md` | 各包变更历史（**单一中文数据源**，由 `pnpm version` 维护） |
| `apps/docs/src/pages/changelog.md` | docs 中文汇总页（**自动生成**，勿手改） |
| `apps/docs/i18n/en/.../changelog.md` | docs 英文汇总页（**人工翻译**） |
| `~/.npmrc` | npm 认证 token（本地，不进 git） |
| `pnpm-lock.yaml` | pnpm 锁文件（进 git） |

### 6.3 文档同步策略

| 数据源 | 同步方向 | 维护方式 |
|--------|---------|---------|
| `packages/ui-tokens/CHANGELOG.md` | → `apps/docs/src/pages/changelog.md` | **单一中文数据源**，由 `pnpm version` 自动同步 |
| `packages/ui-react/CHANGELOG.md` | → 同上 | 同上 |
| `packages/core/CHANGELOG.md` | → 同上 | 同上 |
| `packages/editor-store/CHANGELOG.md` | → 同上 | 同上 |
| `packages/react-editor/CHANGELOG.md` | → 同上 | 同上 |
| `apps/docs/i18n/en/.../changelog.md` | 无 | **人工翻译**（发布后请同步翻译） |

---

## 七、应急处理

### 7.1 误发布 / 误 bump

```bash
# 1. 撤销本地 commit
git reset --hard HEAD~1

# 2. 如果已 publish 到 npm，且发布时间 < 72h，可 unpublish 重发：
npm unpublish @ydesign/<pkg>@<version>

# 3. 如果 > 72h，按 SemVer 直接发新版（向前修复）
```

### 7.2 publish 中途失败（部分包发了，部分没发）

```bash
# 重试 release，已发的包会被 changesets 自动 skip
pnpm release
```

### 7.3 Token 失效 / 泄露

```bash
# 1. 浏览器打开 https://www.npmjs.com/settings/~/tokens 把旧 token Revoke
# 2. 生成新 GAT（同 2.2 步骤），勾选 Bypass 2FA
# 3. 重写 ~/.npmrc
echo "//registry.npmjs.org/:_authToken=npm_新token" > ~/.npmrc
```

### 7.4 changeset status 报"包变了但没有 changeset"

```bash
# 如果这次改动确实不需要 bump（如改了 README）
pnpm changeset --empty

# 如果改动需要 bump 但忘了写
pnpm changeset
```

### 7.5 build:libs 失败但 turbo 显示 cache hit

```bash
# 清缓存重跑
pnpm exec turbo run build --force --filter=@ydesign/ui-tokens --filter=@ydesign/ui-react --filter=@ydesign/core --filter=@ydesign/editor-store --filter=@ydesign/react-editor
```

### 7.6 docs 部署失败 / gh-pages 推送被拒

```bash
# 检查脚本里 REPO_URL 和你 GitHub PAT 权限
# PAT 需要 repo 范围 (private repo 推送)
# 可以在 https://github.com/settings/tokens 生成新的 PAT
```

---

## 进阶（可选）

### 接入 GitHub Actions 自动发布

接入 [changesets/action](https://github.com/changesets/action) 后，工作流变成：

```
改完代码 → 写 changeset → push 到 master
            ↓
   GitHub Actions 自动开一个 "Version PR"（包含所有 bump）
            ↓
   review + merge 这个 PR
            ↓
   GitHub Actions 自动 publish 到 npm + 打 tag
```

需要在 GitHub 仓库 secrets 里配置 `NPM_TOKEN`（即 `~/.npmrc` 里那个 GAT）。

> 配置方法见 [Changesets GitHub Action 文档](https://github.com/changesets/action)。
