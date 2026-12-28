# Changesets

本目录由 [Changesets](https://github.com/changesets/changesets) 管理，是 monorepo 的"待发布"声明区。

## 工作流（一句话版）

> 改完代码 → `pnpm changeset` 写一份 → 发布前 `pnpm run version` 自动 bump → `pnpm release` 发布到 npm。

## 完整流程

### 1. 写一个 changeset（每次改完功能 / 修 bug 都写一个）

```bash
pnpm changeset
```

CLI 会按顺序问：

1. **Which packages would you like to include?**（哪些包受影响）
2. **Which packages should have a major bump?**（哪些走 major）
3. **Which packages should have a minor bump?**（哪些走 minor）
4. **Which packages should have a patch bump?**（哪些走 patch）
5. **Please enter a summary**（一句话描述，将进入 CHANGELOG）

完成后会在 `.changeset/<random-name>.md` 生成一份"待发布单"，**记得 commit**。

### 2. 准备发布

```bash
pnpm run version
```

> ⚠️ 请使用 `pnpm run version`，不要用 `pnpm version`（后者会触发 pnpm 内置的 Node 版本查询）。

会自动：

- 读取所有 `.changeset/*.md`
- 按拓扑顺序计算每个包应该升到哪个版本
- 更新所有受影响包的 `package.json#version`
- 自动同步内部依赖范围（如 `react-editor` 的 `"@ydesign/core": "workspace:^"` 在发布时会被替换成具体版本）
- 自动追加内容到各包的 `CHANGELOG.md`
- 删除已消费的 `.changeset/*.md`
- 更新本地 lockfile

**审阅** diff 没问题后 commit。

### 3. 发布到 npm

```bash
pnpm release
```

先构建 `schema`、`core`、`react-editor`，再按拓扑顺序发布版本号有变化的包，并打 git tag。完成后执行 `git push --follow-tags`。

首次发布前需要登录 npm：在 [npm tokens](https://www.npmjs.com/settings/~/tokens) 生成对 `@ydesign` 和 `create-ydesign` 有读写权限的 Granular Access Token，写入本机 `~/.npmrc`，用 `npm whoami` 确认。token 等同密码，不要提交到仓库。

中途失败时重新执行 `pnpm release`，已发布的版本会自动跳过。

### 4. 发布脚手架

`create-ydesign` 不由 Changesets 管理。先手动更新它的 `package.json` 版本号和 `CHANGELOG.md` 并提交，再执行：

```bash
cd packages/create-ydesign
npm publish
```

模板依赖的是 `latest`，所以要在 `@ydesign/react-editor` 发布之后再发。

## 常见操作

| 场景 | 命令 |
|------|------|
| 不知道现在还有哪些"待发布单" | `pnpm changeset status` |
| 想给某个 changeset 加 / 改内容 | 直接编辑 `.changeset/<name>.md` |
| 误写了想撤销 | 删除 `.changeset/<name>.md` 即可 |
| 想给单包预发版（beta / rc） | `pnpm changeset pre enter beta` 进入预发模式 |

## 为什么用 Changesets

- **零心智成本**：写一份 markdown，剩下交给工具
- **跨包依赖自动同步**：core 升级了，react-editor 的依赖范围自动跟上
- **CHANGELOG 自动维护**：再也不会忘记写
- **GitHub Actions 集成**（未来）：merge PR 自动开 "Version PR"，再 merge 即发布

详见 [Changesets 官方文档](https://github.com/changesets/changesets)。
