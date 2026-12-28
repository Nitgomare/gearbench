# 齿研台的 Git 手动操作指南

在 Windows 里打开项目文件夹，右键空白处，选择「在终端中打开」。以下命令在 PowerShell 中逐行执行。看清上一条的结果再敲下一条。全文都用 Git 命令管理版本，无需安装图形客户端或配置自动任务。

## 01　先看清手里的项目

| 项目 | 本次交付 |
| --- | --- |
| 公开仓库 | [Nitgomare/gearbench](https://github.com/Nitgomare/gearbench) |
| 本地与远端 | 本地主分支 `main` 跟踪 `origin/main`。`origin` 是 GitHub 仓库在本机的简称 |
| 已保留的旧版本 | `v1.0.0`、`v2.0.0`、`v3.0.0`、`v3.0.1` |
| 4.0 版本 | `ad1adfd` 提交教学功能。`v4.0.0` 标记包含说明和本指南的完整交付 |
| 公开内容 | 产品源码、验收、教师手册、案例、离线包、项目文档 |
| 本地保留 | 教材、扫描件、会议资料、原始 CAD 总装文件。发布的程序内含提取后的模型网格 |

先做一次只读检查。这四行不会改动文件。

```powershell
git rev-parse --show-toplevel
git status -sb
git remote -v
git log --oneline --decorate -5
```

第一行应指向项目根目录。第二行若只显示 ``## main...origin/main``，说明工作区干净，本地与上次获取的远端记录一致。第三行应指向上表仓库。最后一行从新到旧显示五条提交。遇到分页按 `q` 退出。

> **当前电脑已经初始化。** 不用再敲 `git init`，也不用在项目里再次克隆。只想日常保存时，直接用第 03 节。

## 02　弄懂一次保存经过哪几步

| 位置 | 这里有什么 | 怎么检查 |
| --- | --- | --- |
| 工作区 | 正在编辑的文件 | `git diff` 查看已跟踪文件中还没暂存的修改 |
| 暂存区 | 自己挑选的下一次提交内容 | `git diff --cached` |
| 本地仓库 | 已经保存的提交，断网也能查看 | `git log --oneline -5` |
| GitHub | 已推送的分支和标签，其他人可以访问 | `git ls-remote --heads origin main` |

**改完文件 → `git add` 挑选内容 → `git commit` 保存到本地 → `git push` 发送到 GitHub。**

`HEAD` 表示当前检出的提交。分支是一个会随提交前进的名字。标签通常固定在某次交付上。`origin/main` 是本机记录的远端主分支位置，`git fetch origin` 可以把这份记录更新到最新。

第一次练习可以用本项目的真实历史，不用制造一条练习提交。

```powershell
git show --stat ad1adfd
git diff --stat v3.0.1 ad1adfd -- 齿研台/plan.js 齿研台/worm.js
git log --oneline -- 齿研台/worm.js
```

如果新克隆的仓库把中文文件名显示成数字转义，执行 `git config --local core.quotepath false` 后再查看。第二条会列出新增的两个文件，共 153 行。把 `--stat` 去掉，就能逐行看改动。命令中的 `--` 表示后面给的是文件路径。

## 03　日常最常用的一套操作

**开工前**，确认在 `main` 且没有上次未完成的修改。如果有修改，先完成并保存，或参照第 06 节处理。联网时再同步。

```powershell
git status -sb
git pull --ff-only
```

`--ff-only` 只允许主分支直接向前更新。如果本地和远端都产生了新提交，它会停下，避免意外合并。断网时可先做本地工作。

**改完后**，假设这次只改了蜗杆计算和对应测试。实际操作时把文件名换成你改过的文件。执行测试后再暂存。

```powershell
git status --short
git diff -- 齿研台/worm.js
node 验收/course.test.js
git add -- 齿研台/worm.js 验收/course.test.js
git diff --cached --stat
git diff --cached --check
git diff --cached
```

`node` 这一行是项目测试，写文档时可以跳过。新文件不会出现在普通 `git diff` 里，暂存后用 `git diff --cached` 看内容。若暂存后又改了文件，再次 `git add` 才能把新修改放进本次提交。

**确认清单无误后**，用一句话写清本次改了什么。以下提交说明仅供示范。

```powershell
git commit -m "修正蜗杆油温估算并补充散热测试"
git log -1 --oneline
git push
git status -sb
```

只想保存在本机，停在 `commit` 即可。出现 `ahead 1` 表示有一次本地提交还没推送。以后推送会把当前分支上之前未推送的提交一起送出。

> **公开前检查文件名和内容。** 本项目根目录采用白名单。避免直接暂存全部文件或强制添加被忽略的文件。提交过的敏感内容即使后来移除，旧版本也可能保留。

## 04　安全练习一次分支开发

想改教学提示又担心影响主版本，可以从干净的主分支创建分支。下面的例子需要你真正修改并保存一次 README。只看演示时不用执行。

```powershell
git switch main
git switch -c docs/first-lesson
```

在 `README.md` 修改一句课堂说明，保存后执行下面的命令。

```powershell
git diff -- README.md
git add -- README.md
git diff --cached
git commit -m "补充第一次课堂演示的操作提示"
git diff main...HEAD -- README.md
```

若决定采用，先切回主分支、更新，再合并。最后一行才会公开改动。

```powershell
git switch main
git pull --ff-only
git merge --ff-only docs/first-lesson
git push
```

若暂时不用，只执行 `git switch main`。练习提交仍保存在本地分支。下次回去用 `git switch docs/first-lesson`，已有分支无需再加 `-c`。如果快进合并失败，先按第 08 节查看分叉。


## 05　回看旧版和找回文件

**只想打开旧版**，可以从标签导出交付目录。输出放在项目的上一级目录。请使用尚不存在的 ZIP 文件名，避免覆盖旧备份。

```powershell
git tag --list --sort=-v:refname
git archive --format=zip --output="../GearBench-3.0.1-demo.zip" v3.0.1 -- 齿研台-交付版
```

解压后打开里面的 HTML。当前源码和主分支保持原样。这里只包含当时已提交的文件，未跟踪的本地教材不在其中。

**只想找回一个文件**，例如要对比 4.0 的蜗杆计算，先看历史内容。

```powershell
git show "v4.0.0:齿研台/worm.js"
git diff v4.0.0 -- 齿研台/worm.js
```

确实要换回去时，先确认 `git status --short` 没有输出，确保当前工作已经提交。下面的 `restore` 会覆盖指定文件的工作区内容，其他文件保持原样。

```powershell
git restore --source=v4.0.0 --worktree -- 齿研台/worm.js
git diff -- 齿研台/worm.js
```

若差异正是想要的，先测试，再按第 03 节提交。若文件本来就与 4.0 相同，`git diff` 没有输出是正常的。

## 06　改错了怎么办

| 当前情况 | 手动处理 | 结果 |
| --- | --- | --- |
| 误把文件放入暂存区 | `git restore --staged -- README.md` | 撤出暂存，保留编辑内容 |
| 修改后想暂时换任务 | `git stash push -u -m "暂存课程设计修改"` | 收起已跟踪的改动和未跟踪文件，忽略文件除外 |
| 想取回刚收起的工作 | `git stash list` 后确认编号，再用 `git stash apply 'stash@{0}'` | 应用到当前工作区，保留暂存的副本 |
| 刚提交，漏了一个文件 | 把漏掉的文件单独 `add` 后再提交一次 | 历史保留，两次提交均可追溯 |
| 已经推送，发现整次提交有错 | 先用 `git show --stat HEAD` 核实，再按下文处理 | 新增一条抵消错误的提交 |
| 想找曾经切换过的提交 | `git reflog -10` | 查看本机近期记录，记下需要的提交号 |

下面是撤销**最新一条普通提交**的例子。仅在工作区干净、看过变更并确认要撤销整条提交后执行。不要拿本次发布直接练习。

```powershell
git show --stat HEAD
git revert --no-edit HEAD
git log -2 --oneline
```

重新测试，确认结果后再 `git push`。若撤销中遇到冲突而你想退出本次撤销，执行 `git revert --abort`。避免用强制推送改写共享历史。

## 07　下一次发布新版本

假设下一版为 **4.0.1**。以下是将来的示例，请勿在本次交付上重复打标签。

1. 完成代码修改和测试。在 `验收/build.py` 中将本版压缩包名称改为新版本名。更新教师手册、`CHANGELOG.md` 和 `README.md` 中的版本下载地址。
2. 运行 `python 验收/build.py` 生成单文件和离线包，再运行 `python 验收/offline.py`。构建会改写交付目录。不要直接编辑自动生成的 `齿研台.html`。
3. 用 `git status --short` 检查新旧包。按第 03 节明确添加本次代码、文档、测试和交付文件，再提交。旧 ZIP 应当保持不变。
4. 查看最新提交，确认工作区干净，检查新标签尚不存在，然后给已测过的提交打标签。

```powershell
git status -sb
git log -1 --oneline
git tag --list v4.0.1
git tag -a v4.0.1 -m "齿研台 4.0.1"
git push origin main
git push origin v4.0.1
git ls-remote --tags origin "refs/tags/v4.0.1*"
```

只把指定标签发给 GitHub。附注标签查到两行很正常，带 `^{}` 的一行指向实际提交。标签指向已提交的项目内容，不包含还没提交的工作区修改。

## 08　看到这些提示怎么判断

| 提示 | 先做什么 |
| --- | --- |
| `M`、`??`、`A` | 依次表示修改、未跟踪、新增到暂存区。短状态的左列是暂存区，右列是工作区 |
| `nothing to commit` | 核对文件是否保存、当前目录是否正确。新文件不显示时使用 `git check-ignore -v -- 文件名` |
| `behind 1` | 工作区干净时执行 `git pull --ff-only` |
| `non-fast-forward` 或 `diverged` | 先获取远端记录，查看双方提交。不要强推 |
| `not a git repository` | 用文件管理器打开含 `.git` 的项目根目录，再打开终端 |
| `Authentication failed` | 检查 `git remote -v`，按本机凭据管理器或 GitHub 登录提示操作。不要把密码或令牌写进仓库地址 |

### 双方都有新提交

先看差异。输出里 `<` 是本地独有，`>` 是远端独有。

```powershell
git fetch origin
git log --oneline --left-right HEAD...origin/main
```

如果你在 `main`，工作区干净，并确定要保留两边的修改，可以执行 `git merge --no-edit origin/main`。冲突时先执行 `git status`，逐个编辑冲突文件，保留想要的内容，去除冲突标记。逐个 `git add -- 文件名`，检查后 `git commit -m "合并远端修改并解决冲突"`。测试通过后再推送。合并尚未完成且想取消时用 `git merge --abort`。

### 更换电脑或网络

新电脑在一个空的父目录打开终端，克隆一次。随后进入项目。已有同名文件夹时请选择别的空位置。

```powershell
git clone https://github.com/Nitgomare/gearbench.git
cd gearbench
git status -sb
git config --local --get user.name
git config --local --get user.email
```

克隆不会携带旧电脑的本地配置。用 `git config --get user.name` 和 `git config --get user.email` 检查实际生效的身份。若需修改，只给当前项目设置 `git config --local user.name "你的公开用户名"` 和 `git config --local user.email "GitHub 设置里提供的隐私邮箱"`。把引号内的示例替换为真实设置。提交身份和推送登录分别管理。

本次发布时，原电脑沿用了系统已有的本机代理，仅在此仓库给 GitHub 配置。换网络后若出现连接重置，先检查本地配置与网络。配置值可能包含私人信息，不要把输出直接发给他人。

```powershell
git config --local --get http.https://github.com/.proxy
git ls-remote origin HEAD
```

仅在已确认新网络可以直接访问 GitHub，且此设置已过期时，记下原设置并执行 `git config --local --unset http.https://github.com/.proxy`，然后再次测试。无需改全局配置。

## 09　一分钟速查

| 想做什么 | 命令 |
| --- | --- |
| 看当前分支和修改 | `git status -sb` |
| 看改了哪几行 | `git diff` |
| 选一个文件 | `git add -- README.md` |
| 看这次准备保存的内容 | `git diff --cached` |
| 保存本地版本 | `git commit -m "补充课堂说明"` |
| 同步到公开仓库 | `git push` |
| 查最近的提交 | `git log --oneline --decorate -8` |
| 查某个命令的简要帮助 | `git restore -h` |

**记住两个检查点。** 提交前检查暂存区，推送前检查即将公开的提交。需要帮助时，先保留当前工作，用 `git status` 看清状态再操作。


## 10　邀请同学一起维护齿研台

### 先决定对方能做什么

| 目标 | 建议做法 |
| --- | --- |
| 偶尔贡献一个修复或教学案例 | 对方从公开项目 Fork 到自己的账号，再发 Pull Request（合并请求，简称 PR）。无需授予原仓库写权限 |
| 长期一起改代码、审查和合并 | 保持现有个人仓库，邀请 Collaborator。对方可以写入仓库，适合信任的组员 |
| 一起邀请成员、配置主分支规则和管理仓库设置 | 考虑把仓库转到 GitHub Organization，再为确实需要的人授予仓库 Admin。无需把所有人设为组织所有者 |

个人仓库只有所有者和协作者两个权限层级。协作者无法成为个人仓库的第二位所有者。组织仓库可以把日常维护和管理权限分开。详见 [个人仓库权限](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/permission-levels-for-a-personal-account-repository) 和 [组织仓库角色](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization)。

### 由仓库所有者发邀请

1. 请对方提供 GitHub 用户名，核对账号头像和主页。每人用自己的账号。
2. 登录仓库所有者账号，打开 [齿研台协作者设置](https://github.com/Nitgomare/gearbench/settings/access)。也可以从仓库主页依次点 `Settings → Access → Collaborators`。
3. 点 `Add people`，输入用户名，核对后点添加。对方接受邀请后获得写权限。参见 [GitHub 邀请步骤](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/inviting-collaborators-to-a-personal-repository)。
4. 对方退出项目时，在同一页面移除其协作权限。公开仓库仍可被读取。

### 建议先保护主分支

当前项目以 `main` 作为课堂可用版本。邀请协作者本身不会要求他先通过审查。若希望强制执行，可在 GitHub 的 `Settings → Branches → Add classic branch protection rule` 中填写 `main`，勾选 `Require a pull request before merging` 和 `Require approvals`，将批准人数设为 1，再保存。两人小组由另一人审查。若希望规则也约束管理员，检查禁止绕过规则的选项，提前考虑另一人暂时无法审查时如何安排发布。参见 [GitHub 分支保护设置](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule)。

> 开启主分支保护后，第 03、04、07 节里直接向主分支推送的步骤改为下面的分支和 PR 流程。Git 负责提交和推送，邀请、审批和合并请求在 GitHub 网页上手动办理。

### 协作者手动提交一次修改

第一次先按第 08 节克隆并设置自己的提交身份。以后每次新任务从更新后的主分支开始。以补充课堂说明为例。

```powershell
git switch main
git pull --ff-only
git switch -c docs/worm-lesson
```

修改并保存 `README.md`，确认只包含自己的改动。

```powershell
git diff -- README.md
git add -- README.md
git diff --cached
git commit -m "补充蜗杆散热课堂练习"
git push -u origin docs/worm-lesson
```

1. 协作者打开 [新建合并请求](https://github.com/Nitgomare/gearbench/compare)，选 `base: main` 和 `compare: docs/worm-lesson`。点击 `Create pull request`，说明修改原因和验证方法。
2. 另一人进入 `Files changed` 查看差异，再通过 `Review changes` 提出修改或批准。若需要改动，原作者继续在同一分支提交并执行 `git push`，同一条 PR 会更新。
3. 检查通过后，由有权限的人点击 `Merge pull request` 并确认。合并后，两个人分别在本机同步。

```powershell
git switch main
git pull --ff-only
git log -3 --oneline
```

**建议分工**　一个人负责轴系与三维装配，另一个人负责计算和课程内容。修改同一个文件前先沟通。交付版 HTML 和 ZIP 由发布负责人在合并后统一构建并提交，避免两人同时改写生成文件。
