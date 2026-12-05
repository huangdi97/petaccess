# R1_FINAL_CLOSURE_REPORT — v0.3-R1-STATIC-LOCAL-WEB-MINIPROGRAM

本轮回答母版 §35 的 20 个问题，全部基于本会话实测。

## 1. 依赖项

| # | 问题 | 回答 |
|---|---|---|
| 1 | 是否真正无需自建服务器 | **是**。静态站点与小程序都没有任何指向自建 API 的请求（源码扫描 + 产物扫描 + 浏览器记录 0 跨域请求） |
| 2 | 是否真正无需地图 Key | **是**。静态构建不加载地图 SDK；L0 城市目录/列表完成全部主任务 |
| 3 | 是否真正无需 AI Key | **是**。构建与运行均无 AI 调用 |
| 4 | 是否真正无需登录 | **是**。无登录入口、无 token、无 `wx.login`；个人数据在本设备 |
| 5 | Web 是否实际可运行 | **是**。`pnpm build:web:static` 成功；静态服务器 + Chrome 验收 13/13 PASS |
| 6 | 小程序是否实际可构建 | **是**。39 文件 / 123.1 KB，`miniprogram/` 可导入 |
| 7 | 小程序是否完成开发工具运行 | **否 — NOT_VERIFIED**（本机无 DevTools） |
| 8 | 小程序是否完成真机运行 | **否 — BLOCKED_EXTERNAL**（无 AppID/设备） |
| 9 | 本地规则判断是否与原引擎一致 | **是（evaluator.py 范围）**：49 用例 51/51 逐字段一致 |
| 10 | 数据包是否经过校验 | **是**。构建 fail-closed + 独立校验器重算 SHA-256（0 error） |
| 11 | 真实公共数据覆盖多少城市和场所 | **0**，见 #12 |
| 12 | 是否仍存在未审核数据 | 数据包中**不存在**未审核记录；23 条人工批准的候选**未发布**（缺来源补齐 + 公开发布授权） |
| 13 | 私人记录是否与公开数据隔离 | **是**（不同存储/不同文件，测试断言观察不出现在公共包） |
| 14 | 当前哪些功能真正支持离线 | 已加载后：浏览、搜索、场所详情、规则判断、宠物、收藏、观察、草稿、导出、断网刷新（SW） |
| 15 | 哪些功能需要可选联网 | 首次加载静态资源；外部来源链接；未来远程数据更新 |
| 16 | 是否存在公共数据发布阻塞 | **是**：真实数据需一手来源补齐 + 所有者授权（`BLOCKED_HUMAN`） |
| 17 | 正式上线还需哪些条件 | 托管与域名、备案（如适用）、小程序主体/类目/隐私指引/审核、真人视觉验收 |
| 18 | 现有 Connected Mode 是否保留 | **是**。源码未改，原构建命令通过 |
| 19 | 最新 Web 与小程序截图 | `artifacts/static-local-r1/screenshots/`（Web 8 张）；小程序无截图（无 DevTools） |
| 20 | 实际构建产物及 SHA | `artifacts/static-local-r1/manifest.json`；Web `dist-static`、小程序 `miniprogram`、数据包 sha256 见其 manifest |

## 2. 交付清单

代码：`packages/{domain-core,static-data,storage-adapters}`、`apps/client-h5/src/static`、
`apps/client-wechat`、`tools/{dataset-builder,dataset-validator,static-web,wechat}`、
`tests/{domain-parity,local-first,static-data,web-static,wechat}`、`.github/workflows/static-web-ci.yml`。

文档：本目录 10 份报告 + `docs/architecture/STATIC_LOCAL_MVP_R1.md` + ADR-032…036。

产物：`artifacts/static-local-r1/`。

## 3. 明确未做的事

- 未做正式公网部署（无托管授权/域名/备案）。
- 未发布任何真实公共数据（无来源补齐与授权）。
- 未验证小程序 DevTools / 真机。
- 未实现远程数据包更新/回滚、manifest 签名、CSP、SCA。
- 未移植 `v05_resolver.py` 的层级/法条语义。
- 未接入现有 Admin UI 的 registry 导出（G20 PARTIAL）。

## 4. 结论

本轮交付的是**一个在真实浏览器里跑通、可离线刷新、能给出可解释的个体判断、
并且不会伪造公共事实**的 Web 静态产品，加上一个经过构建与核心逻辑测试、
可被开发者工具导入的微信小程序工程；服务器、地图 Key、AI Key、登录都已从首发路径上移除，
同时 Connected 通道与既有治理体系保持完好。

## 5. CI 结果（本会话实测，2026-12-05）

| 工作流 | 结果 | 说明 |
|---|---|---|
| `Static Local CI`（本轮新增） | **success**（push 与 pull_request 均为 success） | 静态数据构建/校验、静态构建、无 API 断言、小程序构建与核心测试、Python 重录一致性、Connected typecheck+build |
| `PR CI`（既有，未改） | **success** 4/4 job | Engineering quality gate (M1) / Frontend typecheck+build / Backend mypy+tests / Playwright subset |

`Static Local CI` 首次跑红的原因与修复（全部为真实缺陷，非噪声）：
1. `node --test <dir>` 在 Node 22 把目录当模块 → 改用显式文件脚本（`pnpm test:static-local`）。
2. 静态视图使用 `var(--token, #hex)` 回退色 → 触发仓库既有「禁止硬编码颜色」门禁 →
   改为纯 token（11 个 SFC），并用 `tests/unit/test_design_tokens.py` 的同一判定自查通过。
3. 新工具/测试文件不在任何 tsconfig → eslint project service 解析失败 → 加入 allowlist；生成产物改为 ignore。
4. `ts>300` / `vue>200` 超限（store.ts 435、StaticPlaceView 319 等）→ 拆分模块与组件、样式抽到 `.css`，
   M1 门禁现在 **PASS（0 FAIL）**。
5. Ruff format check 失败 → 格式化 parity 录制脚本，并重跑录制确认期望值未变。

PR：**https://github.com/huangdi97/petaccess/pull/3**（Draft，未合并）
