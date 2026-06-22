#!/bin/bash
# 手动发布文档到 https://github.com/liaojunhao/open 的 gh-pages 分支
#
# 认证：通过本地 GitHub SSH key 免密推送
# 验证 SSH 是否可用：ssh -T git@github.com
# 配置 SSH key 教程：
#   https://docs.github.com/zh/authentication/connecting-to-github-with-ssh

set -e

# 切到脚本所在目录（apps/docs）
cd "$(dirname "$0")"

REPO_URL="git@github.com:liaojunhao/open.git"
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
git push -f "$REPO_URL" "$BRANCH"

echo ""
echo "✅ 部署完成！访问 https://ydesign.dev"
echo "   （首次绑定自定义域名后，DNS 与 HTTPS 证书可能需要几分钟到几小时生效）"
