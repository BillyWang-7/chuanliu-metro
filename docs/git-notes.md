# 用这个仓库上手 Git

这份笔记只讲和本项目有关、马上用得到的 Git。边看边在项目根目录敲命令，比只看不练快得多。

## 1. 先建立一张地图

把 Git 想成四个格子，代码从左边一步步走到右边：

```
工作区 ──git add──▶ 暂存区 ──git commit──▶ 本地仓库 ──git push──▶ 远程仓库（GitHub）
（你正在改的文件）  （下一次存档要放的改动）  （.git 里的历史）      （别人的电脑 / 网页）
```

- **commit（提交）** 不是「只记下改了什么」，而是**整份项目在那一刻的完整快照**，像游戏存档。每个存档有唯一编号（哈希）和一句说明。
- **tag（标签）** 是给某个存档贴上的版本号，比如本仓库的 `v3.0.0`。标签只是名字，不产生新代码。
- **branch（分支）** 是一张可以移动的书签，指向最新那个存档。主线叫 `main`；每提交一次，`main` 自动向前挪一步。标签不会移动，它永远钉在发布时的那次提交上。
- 所以「保留每个版本」= 每个版本发一次提交 + 打一个标签；「回退」= 把工作区切到某个标签，或从它拉出新分支继续改。

## 2. 现在就能敲的观察命令

```bash
git status                  # 哪些文件改了、哪些已暂存
git log --oneline --decorate --graph   # 提交历史长什么样（分支、标签都看得见）
git tag -n                  # 所有版本标签和说明（本仓库有 v0.1.0 … v3.0.0 共 7 个）
git show --stat v3.0.0      # 这一版包含哪些文件
git show v3.0.0:js/changelog.js | head -30   # 直接看旧版某个文件的内容，不切换工作区
```

## 3. 日常五步

```bash
git status              # 1. 看现状：改了什么
git diff                # 2. 看具体改了哪几行（按 q 退出）
git add -A              # 3. 把所有改动放进暂存区，准备存档
git commit -m "说明这次改了什么"   # 4. 存档，留在本地仓库
git push                # 5. 上传到 GitHub（远程备份 / 发布）
```

本项目发新版不用手动做 3–5 步，`./tools/release.sh vX.Y.Z "说明"` 会替你做「提交 + 打标签 + 导出 zip」，你只需要最后 `git push --follow-tags`。

## 4. 回退：先分清改到哪一步了

| 你的情况 | 怎么办 | 会不会丢东西 |
| --- | --- | --- |
| 改乱了文件，还没 `git add` | `git restore <文件>` | 丢掉这个文件没暂存的改动，回到上次提交的样子 |
| 已经 `git add` 了，还没 `commit` | `git restore --staged <文件>`，需要的话再 `git restore <文件>` | 先退出暂存区，再决定丢不丢 |
| 刚 `commit`，还没 `push`，想撤回这次存档但保留改动 | `git reset --soft HEAD~1` | 提交没了，改动回到暂存区，代码还在 |
| 想看 / 回到某个发布版本 | `git switch --detach v2.1.0`，看完 `git switch main` 回来 | 安全，但切换前先 `git status` 确认工作区干净 |
| 想从旧版本另开一条路继续做 | `git switch -c rollback/v2.1.0 v2.1.0` | 新建分支，不影响 `main` |
| 错误已经推到 GitHub / 别人也看到了 | 用 `git revert <提交>` 做一个「反向提交」来抵消，而不是抹掉历史 | 历史完整可追溯 |

> 红线：不要对已经推送的公共历史用 `git reset --hard` + `git push --force`，那会把别人的同步基础一起改掉。回退已发布版本更稳的做法是发一个修正版（比如 `v3.1.1`），标签历史永远保留。

## 5. 分支：给「试试看」留个安全区

```bash
git switch -c try-new-map    # 从当前位置新建分支并切过去，随便改
# ……改代码、commit……
git switch main              # 不管结果如何，先回主线
git branch -D try-new-map    # 实验不满意，删掉分支，主线毫发无损
```

## 6. GitHub 在这套流程里是什么

GitHub 是第四格「远程仓库」，可以做三件事：

1. **异地备份**：电脑坏了，`git clone` 一下仓库就全回来（包括所有标签）。
2. **在线托管**：本游戏是纯静态文件，开启 GitHub Pages 后，推上 `main` 就自动发布成可分享的网址，见根目录 README 的「发布到网上」。
3. **协作与作品集**：README、提交历史、标签页（Tags / Releases）就是别人看到的第一眼。

第一次推送本仓库（仓库建好后只需做一次）：

```bash
git remote add origin https://github.com/<你的用户名>/chuanliu-metro.git
git push -u origin main --follow-tags
```

以后每次发版结尾 `git push --follow-tags` 即可，`--follow-tags` 会把新版本标签一并推上去。

## 7. 三个常见坑

- **一直只在本地 commit，从没 push**：本地仓库不是备份，硬盘坏了就没了。发完版记得推。
- **在「分离头指针」状态下改代码并提交**：`git switch --detach v2.1.0` 后直接 commit，新提交不属于任何分支，切回 `main` 就找不到。看旧版本可以大胆看，要改就先 `git switch -c 新分支名 v2.1.0`。
- **切换版本时工作区还有没提交的改动**：`git status` 先确认干净；有改动就先 commit，或 `git stash` 暂存起来（`git stash pop` 取回）。

## 8. 留两个问题给自己

1. 为什么 `release.sh` 用「标签」记录版本，而不是用「分支」？如果既用分支又用标签，回退时会遇到什么麻烦？
2. 如果你改了游戏、`commit` 之后发现上一个版本更好，你会用 `git switch --detach v2.1.0` 去看，还是用 `git revert`？两种做法对「保留每个版本」这个目标分别意味着什么？

想清楚这两个问题，再遇到「改坏了怎么办」就不会慌了。
