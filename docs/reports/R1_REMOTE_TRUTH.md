# R1_REMOTE_TRUTH — 仓库接管实测（不引用历史声明）

日期：2026-12-04（本会话）
执行者：接管 Agent

## 0. 环境缺陷（先说，因为影响可复现性）

本机 Git 2.55.0.windows.5 **缺失 HTTPS 传输助手**：
`D:\Code\Git\mingw64\libexec\git-core\` 内只有 `git-remote-ftp.exe`，没有 `git-remote-https.exe`。
因此 `git fetch/push/ls-remote` 一律失败：

```
git: 'remote-https' is not a git command. See 'git --help'.
fatal: remote helper 'https' aborted session
```

处理方式（不修改用户环境、不安装软件）：
- 远端事实用 **`gh api`**（已认证 `huangdi97`，scopes 含 `repo/workflow`）读取权威数据；
- 对象获取用一个临时 venv 里的 **dulwich 1.2.22**（纯 Python smart-HTTP 客户端）把
  `refs/heads/*` 与 `refs/tags/*` 拉进本地仓库并更新 `refs/remotes/origin/*`。
  结果与 `git fetch` 等价：对象进入了本地 odb，`origin/*` 指向真实远端提交。
- 该缺陷使 **git push 无法执行**（第 34 节需要远端写入时）。本轮因此无法推送分支或创建 Draft PR，
  记为 `BLOCKED_EXTERNAL`（工具链），不是产品问题。

## 1. 远端真实状态（`gh api` / `git ls-remote` 等价读取）

| 项 | 实测值 |
|---|---|
| default branch | `master` |
| master HEAD | `58826da21c173b26bdcdc56d336bfcb2c480885a` |
| repo pushed_at | `2026-11-09T09:04:52Z` |
| private | false |

分支（远端，全部）：

```
chore/tauri-212-lockgen                          2aae6b87b7109f0de6300d03a30f92f5d10688a2
feat/blind-ui-compiler-v2                        90d57e6b0b2b0e7a604d6460090357387c16e7c3
feat/blind-ui-productization-v4                  e5a9949c0a87c9dc185eb2ccc8ecfa015f473417
feat/ui-direct-craft-v8                          136a148c4a48757042f082ebb2a7ce1068d2e9cd
feat/ui-human-closure-v5                         70d670c74879008093bfb48a1c682719c1b142ea
feat/ui-product-craft-v7                          346abbd378e519b44f08a16557cd0b62216c9843
feat/ui-product-craft-v7-human-review-final        5d3c19f2b8058a5e46ad12d00075989e5fbe9641
feat/ui-product-craft-v7-runtime-closure          7d4772e74ea8877a788ab5508bf1f6ea05a72a02
feat/ui-product-craft-v7-runtime-final            a83f64fb1e11ff0b796c6555d939e9a25505b0ca
feat/visual-fidelity-recovery                     e724f1c63ee7e05d814df23eab0e1b0ba603ac23
master                                            58826da21c173b26bdcdc56d336bfcb2c480885a
```

Tags：

```
refs/tags/v0.1.0        c84b4cf61fda1b904027aa6899a00a443a1ee383
refs/tags/v0.2.0        99fbc8c03ccf367887cb2f4ab2301e2f246f6660（annotated）
refs/tags/v0.2.0^{}     8eb5f32e12f25180dbbe7272a89cfe0469a9fe32（commit）
```

历史锚点核对（母版给的值 vs 实测）：

| 锚点 | 母版声明 | 实测 | 结论 |
|---|---|---|---|
| master HEAD | `58826da2…` | `58826da2…` | 一致 |
| v0.2.0 tag commit | `8eb5f32e…` | `8eb5f32e…` | 一致 |
| PR #1 | merged | `MERGED`（base `feat/ui-product-craft-v7-human-review-final`） | 一致 |
| PR #2 | merged | `MERGED`（base `master`） | 一致 |

## 2. PR / Release / Actions

PR（`gh pr list --state all`）：

| # | title | state | merged_at | base ← head |
|---|---|---|---|---|
| 2 | promote: UI direct craft v8 baseline to master | MERGED | 2026-11-05T09:47:26Z | master ← feat/ui-product-craft-v7-human-review-final |
| 1 | UI: direct craft v8 — complete frozen PetAccess design | MERGED | 2026-11-05T06:51:13Z | feat/ui-product-craft-v7-human-review-final ← feat/ui-direct-craft-v8 |

Release（`gh release list`）：**只有 `v0.1.0 — Early Preview`（Latest）**。
`v0.2.0` 有 tag，没有 Release —— 与历史 blocker `B-08 / BLOCKED_BY_PUBLIC_API_BASE` 一致。

master 最近 Actions（全部 success，2026-11-09）：

```
42590626494 UI Direct Visual      push master  success
42590626492 PR CI                 push master  success
42590626509 UI Direct Validation  push master  success
42569119204 Android Preview APK   push master  success
```

注：master 现有工作流集合 = `pr-ci.yml / release-ci.yml / android-preview.yml /
android-phone-preview.yml / windows-preview.yml / public-preview-deploy.yml /
preview-stack-validation.yml / ui-direct-* / branch-autofmt.yml`。
**没有 static web / mini program 工作流**，本轮新增 `static-web-ci.yml`。

## 3. 本地真实状态（接管前，未改动）

```
## feat/ui-product-craft-v7-human-review-final...origin/feat/ui-product-craft-v7-human-review-final
 D apps/client-h5/src-tauri/**                (65 个文件在工作区被删除)
 D docs/ui/reference/PetAccess_UI_APPROVED_REFERENCE_2026-09-27.png
?? .android35ev/ .apk66/ .ghlocal/ .visual-v10/
```

- 当前分支不是 master；HEAD `96fb31e7`，其历史包含 `origin/master(旧)=42ed4e34`。
- 本地 `refs/remotes/origin/*` 在本轮 fetch 前是**陈旧**的（master 还指向 `42ed4e34`）。
  这正是母版 §1「不得把历史锚点当作当前事实」的实例。
- 工作区有未提交删除 + 未跟踪构建目录；另有 4 个历史 worktree：`D:/pa-acc`、`D:/pa-fix`、
  `D:/pa-head`、`D:/pa-v010`（均 `prunable`），以及一条 stash
  `r1-worktree-leftovers-r111-session`。

用户本地工作区**未被改动**：删除状态、未跟踪目录、stash 全部原样保留
（补丁快照：`pre-takeover-dirty.patch` / `pre-takeover-status.txt`，存于会话 scratch）。
本轮全部工作在**独立 worktree** `D:\pa-r1`（分支 `feat/static-local-web-miniprogram-r1`，基于
`origin/master@58826da`）内完成，因此不会把用户的删除状态带到新分支。

## 4. 设计母版与既有静态/本地/小程序实现审计

- 设计母版：`docs/MASTER_DESIGN_v0.3_DEV.md`、`docs/ui/UI_RECONSTRUCTION_DESIGN_FREEZE.md`、
  `docs/ui/PETACCESS_CONSUMER_V11_URBAN_SPATIAL_GUIDE.md`、`docs/ui/BLIND_UI_EXECUTABLE_BLUEPRINT.md`、
  `docs/ui/contracts/json/` 均存在并已读取。
- **既有静态数据 / 本地存储 / 小程序：不存在**。
  `apps/` 只有 `admin / client-h5 / client`；`packages/` 只有 `api-client / client-core /
  design-tokens / rule-spec`；无 `datasets/`、无 Service Worker、无 IndexedDB 使用、
  无 `client-wechat`。`apps/client` 是历史 uni-app x 参考工程（ADR-007），不是可发布小程序。
- 结论：本轮不是接续已有 R1 工作，而是从 master 起新建。

## 5. 数据治理真实状态

- `REAL_DATA_PILOT_STATE.md`：10 个真实上海场所，33 条 RuleCandidate，3 条 ObservationCandidate，
  **0 条已发布**。
- `HUMAN_REVIEW_DECISIONS_R2_FINAL.json`（reviewer `huangdi97`，2026-09-16）实测统计：
  **APPROVED 23 / HOLD 9 / REJECTED 5**。
- 因此「有 23 条人工批准候选」是事实，但「已公开发布」不是事实。
  本轮不代签、不代发布；随包数据是 `development_fixture` 的虚构夹具（见
  `docs/reports/R1_STATIC_DATA_REPORT.md`）。

## 6. 本会话产出的 sourceHead

本轮提交写入后由 `git rev-parse HEAD` 记录到
`artifacts/static-local-r1/manifest.json`（见最终报告）。所有证据绑定该提交，
不引用任何历史截图或历史报告数字。
