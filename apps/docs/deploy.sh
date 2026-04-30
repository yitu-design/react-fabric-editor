#!/bin/bash
# 手动发布文档到 https://github.com/liaojunhao/open 的 gh-pages 分支
# 每次执行都会弹出终端交互，要求输入 GitHub 用户名 + PAT

set -e

# 切到脚本所在目录（apps/docs）
cd "$(dirname "$0")"

REPO_URL="https://github.com/liaojunhao/open.git"
BRANCH="gh-pages"

echo "==> 1/3 构建中英双语文档（产物输出到 build/）"
pnpm build

echo "==> 2/3 初始化临时 git 仓用于部署"
cd build
rm -rf .git
git init -q
git checkout -q -b "$BRANCH"
git add .
git -c user.name="docs-deploy" -c user.email="docs-deploy@local" commit -q -m "deploy: $(date +%Y-%m-%d' '%H:%M:%S)"

echo "==> 3/3 推送到 $REPO_URL ($BRANCH)"
echo "    接下来会提示输入 Username 和 Password"
echo "    Username: liaojunhao"
echo "    Password: 粘贴你的 GitHub PAT (ghp_xxx...)"
echo ""
git push -f "$REPO_URL" "$BRANCH"

echo ""
echo "✅ 部署完成！访问 https://liaojunhao.github.io/open/"
