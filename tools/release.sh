#!/usr/bin/env bash
# ============================================================
# 川流地铁 · 版本快照脚本
# 作用：检查版本号 → 提交全部改动 → 打上 git 标签 → 导出可直接游玩的 zip
# 用法：./tools/release.sh v3.1.0 "一句话说明这一版改了什么"
#
# 发版前请先在 js/changelog.js 里改好 APP_VERSION，并在 CHANGELOG 最前面
# 加上这一版的更新说明，再运行本脚本。
# 何时才能发版、版本号怎么升：见 docs/versioning.md（本项目强制标准）。
# 注意：macOS 自带的是旧版 bash，所有变量都写成 ${NAME} 的形式，避免和后面的中文标点粘在一起。
# ============================================================
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION="${1:-}"
NOTE="${2:-}"
USAGE='用法：./tools/release.sh v3.1.0 "一句话说明这一版改了什么"'

if [[ ! "${VERSION}" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "${USAGE}"; exit 1
fi
if [[ -z "${NOTE}" ]]; then
  echo "还差一句更新说明。${USAGE}"; exit 1
fi
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "这里还不是 git 仓库，请先确认在项目根目录运行。"; exit 1
fi
if git rev-parse -q --verify "refs/tags/${VERSION}" >/dev/null; then
  echo "标签 ${VERSION} 已经存在：同一个版本号不能发布两次，请换一个新版本号。"; exit 1
fi
BRANCH="$(git symbolic-ref --short -q HEAD || true)"
if [[ -z "${BRANCH}" ]]; then
  echo "当前正在查看某个旧版本（分离头指针状态）。请先 git switch main 回到主线，再发布新版本。"; exit 1
fi

# 版本号三处对齐：脚本参数 = js/changelog.js 的 APP_VERSION = 版本日志里的一条记录
APP_VER="$(grep -E '^const APP_VERSION' js/changelog.js | head -1 | cut -d"'" -f2)"
if [[ "${APP_VER}" != "${VERSION}" ]]; then
  echo "版本号不一致：js/changelog.js 里的 APP_VERSION 是 ${APP_VER}，脚本要发布的是 ${VERSION}。"
  echo "请先把两者改成同一个版本号再发布。"; exit 1
fi
if ! grep -qE "['\"]version['\"]: *['\"]${VERSION}['\"]" js/changelog.js; then
  echo "js/changelog.js 的 CHANGELOG 里还没有 ${VERSION} 的记录，请先补上版本日志。"; exit 1
fi

if [[ -z "$(git status --porcelain)" ]]; then
  echo "工作区没有新的改动，不需要发布。"; exit 0
fi

# 有 node 就顺便做一次语法检查，避免把写坏的文件存进版本
if command -v node >/dev/null 2>&1; then
  for f in js/*.js; do
    if ! node --check "$f" >/dev/null 2>&1; then
      echo "语法检查没通过：$f ，请先修好再发布。"; exit 1
    fi
  done
fi

git add -A
git commit -m "${VERSION}: ${NOTE}"
git tag -a "${VERSION}" -m "${VERSION} ${NOTE}"

# 导出纯游戏文件（不含 .git、文档、工具），解压后双击 index.html 即可游玩
mkdir -p releases
ZIP="releases/chuanliu-metro-${VERSION}.zip"
git archive --format=zip --prefix="chuanliu-metro-${VERSION}/" -o "${ZIP}" "${VERSION}" index.html styles.css js

echo ""
echo "已保存版本 ${VERSION} （提交 $(git rev-parse --short HEAD)，分支 ${BRANCH}）"
echo "  离线压缩包：${ZIP}"
echo "  查看这一版：git switch --detach ${VERSION}"
echo "  回到主线：  git switch ${BRANCH}"
echo "  推送到 GitHub：git push --follow-tags"
