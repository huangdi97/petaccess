# 外部输入交接单（第 5–8 项）

> 生成：2026-12-25（GMT+8）· 范围：真实数据发布 / 平台凭证 / 上线合规 / 真机与提审
> 用途：把「必须有具名人类或外部主体提供输入才能推进」的四条路径，整理成可照做的清单。
> 纪律：本单只列**步骤、落点、验收标准**；不代替任何决定、签署、授权或凭证申请。

---

## 0. 交接前必读：三处状态口径纠偏

根目录台账是**按时间追加**的，几条结论已被后续执行追上。接手人若直接照抄 `BLOCKERS.md` 会做错事。

| 项 | 历史台账口径 | 2026-12-25 实测口径 |
|---|---|---|
| 规则签署（GOV-01） | `BLOCKERS.md` §218：「仍成立；唯一剩余规则数据发布裁决阻塞」，缺具名评审员对 33 条候选逐条签署 | **已解除**。`R2-FINAL-R3` 由 `huangdi97` 于 2026-09-16 签署 37 行（23 APPROVED / 9 HOLD / 5 REJECTED），见 `HUMAN_REVIEW_DECISIONS_R2_FINAL.json`、`docs/reality_audit/review_decisions_r2_final.json`；生产库已有多批次真实写入（`docs/governance/R2_FINAL_R3_BATCH_02_EXECUTION_AND_BACKLOG_CLOSURE.md`：9 行 = 6 AccessRule + 3 RuleException）。**第 5 项的缺口已不是「规则签署」** |
| 数据集口径（B-32） | 「23 条人工批准候选的一手来源与权利状态补齐 + 静态公开发布授权」 | 该 23 条对应**上海试点**的签署批准分布；而当前静态站消费的是 `datasets/public-data`，城市为 `demo`（虚构）+ `shenzhen`（深圳材料包，22 场所 / 23 规则）。`datasets/fixtures/dev-registry.json` 的 note 明写深圳候选 **no human review decision exists**，故以 `development_fixture` 发布。**这是两套不同的数据，首次静态公开发布范围需由主体明确指定** |
| 小程序 AppID（B-33） | 「当前 `touristappid` 占位」 | `apps/client-wechat/project.config.json` 已是 `wx3abf3ddd170dfdc4`；`miniprogram-ci@2.1.31` 已安装。缺的是**代码上传密钥**、真机与平台审批 |

仍成立：`B-04`、`B-05`、`B-07`、`B-08`、`B-32`（静态公开授权部分）、`B-34`、`BLK-LEGAL-01`、`BLK-PLAT-01`。
另：`LAUNCH_READINESS_CHECKLIST.md` 结论停在 2026-09-13（`READY_FOR_PUBLIC_BETA = NO`，P01 待 GOV-01、P02 待 ENV-01），`PRODUCTION_STATE.md` 为 10-14 口径，**均早于本单**；以本单 + 第 7 节复核命令为准。

### 依赖顺序

```
5 静态数据公开授权 ──> 7 域名/托管/律师 ──> 8 真机与提审
6 平台凭证（地图 / AI / 小程序密钥）── 横向影响 7、8 的「真实能力声明」
B-08 Public API ── 桌面 / Android signed Release 链，与静态站、小程序不是同一 Gate，但共用域名与主体
```

`6` 可并行先做（不依赖 5）；`7.3`（signed Release）与静态站上线互不阻塞，不要混为一谈。

---

## 1. 第 5 项｜真实数据静态公开发布（B-32 · G21 / G39）

### 现状（已就绪）

- `datasets/public-data/manifest.json`：`dataset_version=2026.12.20`、`published_at=2026-12-20T04:59:46Z`、**`publication_status=development_fixture`**、`source_commit=null`；2 城市 / 27 场所 / 35 规则 / 54 来源 / `redirects={}` / `tombstones=[]`。
- 构建器 `tools/dataset-builder/build.mjs` 已实现 fail-closed 硬校验：
  - 可发布决策词表 `PUBLISHABLE_DECISIONS = {APPROVED, APPROVED_WITH_NOTE}`；
  - `publication_status=reviewed` 时 registry 顶层必须同为 `reviewed`，否则拒绝（*"refusing to publish a development fixture as reviewed public data"*）；
  - 规则须带 `rule.decision.reviewer`（否则 *"marked APPROVED without a named reviewer"*）；
  - `facilities` 与 `publishable` 的 `reality` 须逐条具备 `decision.reviewer` / `final_decision` / `reviewed_at` 及可匹配的 `source_id`；
  - 媒体须在 `datasets/fixtures/review-log.json` 有与**当前字节 SHA-256** 匹配的批准记录（`node --experimental-strip-types tools/maintainer/cli.mjs review-queue`）；
  - `FRESH_DAYS=180` / `AGING_DAYS=365`，与 Web 端新鲜度注解同源。
- `AGENTS.md` 与 `dev-registry.json` 明令：demo 为虚构场所，**不得**以 `reviewed` 发布。

### 需要你提供的输入

| # | 输入 | 落点 / 格式 | 责任 |
|---|---|---|---|
| 5.1 | **首次静态公开范围决定**：以上海 R2-FINAL 的 23 条批准候选，还是以深圳材料包为基础 | 书面决定（一句话即可） | 产品所有者 |
| 5.2 | 一手来源与权利状态逐条补齐 | 每条 `source_id` 对应一手 URL / 发布机构 / 许可三标志 `display_allowed` `redistribution_allowed` `storage_allowed`；`search_snippet` 补为 `primary_direct` | 具名资料复核人 |
| 5.3 | 逐条人工决策 | registry 内 `rules[].decision`、`facilities[]`、`reality[]` 各带 `{final_decision, reviewer, reviewed_at}`（ISO 8601） | **具名评审员**；AI 不得代签 |
| 5.4 | 媒体批准 | `review-log.json` 增加 media 批准项（reviewer / reviewed_at / 当前字节 sha256）；3 张 Commons 候选见 `datasets/registry/shenzhen-media-candidates.json` | 具名评审员 |
| 5.5 | **「授权以 `reviewed` 静态公开发布」的明确决定**，并注明是否保留 demo 虚构城市 | 书面决定；若选深圳包，建议 reviewed 产物剔除 demo 城市 | 产品所有者 |
| 5.6 | reviewed registry 文件 | `datasets/registry/<city>-reviewed.json`，顶层 `publication_status="reviewed"`，`--source-commit` 用真实 commit | 拿到 5.1–5.5 后由维护者生成 |

### 拿到后执行（按顺序）

```bash
pnpm data:build --registry datasets/registry/<city>-reviewed.json --publication-status reviewed --source-commit <sha>
pnpm data:validate
pnpm build:web:static          # 本机沙箱会拦组装阶段，见下注
node tools/wechat/build.mjs    # 同步小程序数据包
pnpm test:static-local && pnpm test:wechat && pnpm accept:web:static
pnpm quality:static && pnpm quality:visual:update && pnpm quality:visual
```

> 注：`pnpm build:web:static` 的 `assemble.mjs` 阶段在本机沙箱被拦（递归 `cpSync`），需按 `tools/static-web/assemble.mjs` 逻辑逐文件复制 `datasets/public-data` 与 `public-static`，并按 `assets` + `manifest.files` 重算 `precache.json`。这是已复现的环境限制，不是数据问题。

### 验收标准（全部满足才写 PASS）

- `manifest.publication_status == "reviewed"`、`source_commit` 非空；若决定剔除，则 `supported_cities` 不含 `demo`。
- `pnpm data:validate` 0 error，SHA-256 清单逐条匹配；`build-report.json` 中 `rules_dropped_unsigned_or_rejected` 与 `dropped_reality_unpublished` 可解释，**不存在「未签署却发布」**。
- 全量回归：`test:static-local` 233、`test:wechat` 56、`accept:web:static` 112、`quality:static` 7，`quality:visual` 0 diff / 0 a11y issue（数据变化后需 `--update` 重建几何基线并复核）。
- 红线：不得把 `development_fixture` 冒充 `reviewed`；不得由 AI 填 `reviewer`；不得把 `UNKNOWN` 写成允许或禁止。

**不做会怎样**：静态站与小程序只能标注 `development_fixture`，G21 / G39 保持 `BLOCKED_HUMAN`，不得对外宣称「真实数据已发布」。

---

## 2. 第 6 项｜平台凭证（B-04 / B-05 / B-33 · G08 / G09 / G32）

| # | 缺的输入 | 具体动作 | 责任 |
|---|---|---|---|
| 6.1 | `TENCENT_MAP_KEY_CLIENT` / `TENCENT_MAP_KEY_SERVER` | 腾讯位置服务账号开通 JavaScript GL + WebService 能力并配置 Key 授权边界 | 账号主体 |
| 6.2 | Vision/OCR provider 选型 + `AI_API_KEY` | 选型（如通义 / 腾讯云）→ 填 `.env` → 在 `app/providers/factory.py` 落 adapter（接口已冻结，Mock 为确定性输出） | 主体选型 |
| 6.3 | `WX_APPID` + `WX_PRIVATE_KEY` | 在 mp.weixin.qq.com → 开发管理 → 开发设置 → 小程序代码上传 → 生成密钥，下载 `private.<appid>.key`；**密钥只下载一次，不要提交进仓库** | 小程序主体 |
| 6.4 | 服务商书面确认（`COMPLIANCE_GATE.md` §1） | 三个问题：腾讯位置服务协议是否允许「POI 与自建规则数据叠加展示」；自绘 Zone 覆盖层是否需单独审图；WGS84→GCJ-02 转换的责任方与合规口径 | 主体向服务商确认 |

### 拿到后执行与验收

```bash
# 地图：代码侧设置为 MAP_PROVIDER=tencent、FEATURE_REAL_MAP=true，再跑 require_real_map=true Phone Preview
# 小程序：
WX_APPID=wx3abf3ddd170dfdc4 WX_PRIVATE_KEY=./apps/client-wechat/private.<appid>.key \
  pnpm wechat:preview
WX_APPID=... WX_PRIVATE_KEY=... pnpm wechat:upload --version 1.0.0 --desc "首个体验版"
```

- `/api/v1/ai/map/config` → `provider=tencent`, `real_enabled=true`；`/api/v1/ai/map/translate` → `provider=tencent`, `coordinate_system=GCJ-02`；Android packaged runtime Review Board → `Map provider = tencent`；`PETACCESS_REQUIRE_REAL_MAP=1` journey PASS。
- `/ai/pet-vision` 返回真实建议**且要求用户确认**；服务犬 / 体重永不由图片认定，不得为让 G09 变绿绕过该契约。
- 红线：无 Key 时地图功能与真实坐标仍可用，但**只能声明 provider-neutral fallback**，不得宣称「真实腾讯底图已接入」；真实 AI 识别保持 `BLOCKED_EXTERNAL`。

---

## 3. 第 7 项｜上线合规（B-07 / B-34 / BLK-LEGAL-01 / B-08）

### 7.1 法律文本（BLK-LEGAL-01 · P07 / P16 / P12）

`docs/legal/` 下 6 份草案全部标注 `LEGAL_REVIEW_REQUIRED`：`PRIVACY_POLICY_DRAFT.md`、`USER_AGREEMENT_DRAFT.md`、`DATA_METHODOLOGY_DRAFT.md`、`CORRECTION_APPEAL_POLICY_DRAFT.md`、`OPERATOR_CLAIM_TERMS_DRAFT.md`、`DISCLAIMER_DRAFT.md`。索引与事实基线见 `docs/legal/README.md`。

需要你提供：执业律师审阅意见；并填平草案中留空的 4 项主体信息 —— **运营主体全称 / 注册地址 / 联系方式、个人信息保护负责人及联系方式、域名与备案号、数据存储地域**。

判定：`COMPLIANCE_GATE = PASS_WITH_EXTERNAL_LEGAL_REVIEW`；**不得对外展示草案为正式条款**。

### 7.2 域名 / 备案 / 托管（B-07 / B-34 · G33 公网部分 / G38 / G39）

需要你提供：托管方式决定（GitHub Pages 项目页 / Cloudflare Pages / 国内合规静态托管）与**费用及 DNS 修改授权**、域名、ICP 备案、内容治理与隐私披露的对外确认。

拿到后执行：上传 `artifacts/static-local-r1/web-dist` 或 CI artifact `static-local-web` → 配置子路径 base → 验证深链接与离线（`precache.json` 74 条路径全部可达）。`static-web-ci.yml` 目前只上传 artifact，**没有部署步骤**，这是刻意的（无授权不得部署）。

红线：未经授权不得购买资源、注册域名或修改 DNS。

### 7.3 signed Release Public API（B-08）

需要你提供：真实 HTTPS PetAccess API + GitHub Repository Variable `PETACCESS_PUBLIC_API_BASE=https://<真实域名>/api/v1`。

`scripts/release/verify_public_api.cjs` 的硬约束：必须 HTTPS、路径以 `/api/v1` 结尾、不得含内嵌凭据 / query / fragment；并要求 `/api/v1/ping` 与 `/health` 都证明是在线 PetAccess API。

执行顺序：部署真实 API → 配置 Repository Variable → 确认两个端点可从 GitHub runner 访问 → 授权 tag / release 流程。**当前事实**：`v0.2.0` tag 打在 `8eb5f32e`，Release CI run `42126081165` 在 `Verify packaged runtime API` 按设计失败（`public-api-preflight: PETACCESS_PUBLIC_API_BASE is required`），Windows NSIS / Android signed APK / Checksums+SBOM 三个 job 因 `needs` 被 skip —— **v0.2.0 目前没有任何发布产物**；仓库 variables 0 个、environments 0 个，secrets 仅 4 个 Android 签名项。

解除后最小动作：配置变量 → 对现成 tag 的 run 执行 `rerun`（`gh workflow run` 不适用于 tag 视图），或把 tag 重打到同一 SHA。验收：Release CI 的 `Verify packaged runtime API` PASS，随后 signed jobs 才允许执行。

> 提醒：`PETACCESS_PHONE_PREVIEW_API_BASE` 缺失会让 **standalone Android Phone Preview** 显示 `BLOCKED_BY_API_BASE`，但不阻塞 USB / emulator Preview；与本节不是同一 Gate。

---

## 4. 第 8 项｜真机与提审（B-33 / BLK-PLAT-01 · G32 / G37）

操作依据以 `docs/WECHAT_LAUNCH.md` 为准（该文档按当前代码写成，比 `BLOCKERS.md` B-33 更新）。

| # | 步骤 | 主体要提供 / 填写 |
|---|---|---|
| 8.1 | **小程序备案（硬性前置，1–3 周）** | 主体证件（个人身份证 / 企业营业执照）、负责人信息与手机号；服务内容填「信息查询 / 工具」，说明为城市公共空间动物准入规则与现场信息查询、不涉及交易、不收集用户信息；无服务器 → 备案选「无域名」或说明不联网 |
| 8.2 | 服务类目 | **工具 → 信息查询**；不要选宠物医疗 / 宠物交易 / 生活服务-宠物等需资质类目 |
| 8.3 | 用户隐私保护指引（后台逐项填） | 按 `docs/WECHAT_LAUNCH.md` §一.3 表格：位置信息 = **是**（仅用户主动点「按距离排序」时读一次，不存储不上传）；手机号 / openid / 上传用户内容 / 第三方 SDK = 否；本机存储用途列全（收藏、关注、最近查看、宠物档案、个人观察、贡献草稿、查询偏好）。**须与 7.1 隐私政策草案一致** |
| 8.4 | `getLocation` 隐私接口审批 | 提交审批；另注意贡献结构化表单无自由评论区，但**上传图片仍需内容安全接口**（如 `security.imgSecCheck`），当前代码未接入 —— 属代码侧待补，可在拿到 6.3 后由我补 |
| 8.5 | 提交审核素材 | 3–5 张截图（探索 / 地图含底部弹层 / 场所概览 / 场所规则 / 我的）；功能描述可直接用 `docs/WECHAT_LAUNCH.md` §一.4 文案；测试说明「无需登录与测试账号」；数据来源指向 `docs/COORDS_AND_MEDIA.md` 与数据集 `sources.json` |
| 8.6 | 真机验收 | 微信开发者工具安装 + 一台真机；导入 `apps/client-wechat` → 预览 → 真机跑 发现 / 搜索 / 场所 / 判断 / 分享 / 记录 → 回填 `R1_WECHAT_RUNTIME_REPORT.md` §6 |
| 8.7 | 版本管理 | 开发版 → 体验版 → 提交审核 → 发布；发布前用体验版真机走首屏、地图、键盘、返回栈、分享 |

验收标准：G32 / G37 PASS；`R1_WECHAT_RUNTIME_REPORT.md` §6 有真机实测记录；平台审核通过。
红线：**不得把「可构建」说成「可上线」**；`SUBMISSION_PENDING` 不等于发布成功。

---

## 5. 一页待填清单（可直接转给主体）

| 输入 | 落点 | 责任 | 状态 |
|---|---|---|---|
| 首次静态公开范围 + 「授权 reviewed 发布」决定 | 书面决定 / 本单归档 | 产品所有者 | 待填 |
| 逐条一手来源与权利状态 | reviewed registry | 具名资料复核人 | 待填 |
| 逐条 `final_decision` / `reviewer` / `reviewed_at` | reviewed registry、review-log | 具名评审员 | 待填 |
| 腾讯地图 client/server Key | `.env` / CI secrets | 账号主体 | 待填 |
| Vision/OCR provider 选型 + `AI_API_KEY` | `.env` | 账号主体 | 待填 |
| 小程序代码上传密钥 `private.<appid>.key` | 本机（**不入库**） | 小程序主体 | 待填 |
| 6 份草案律师意见 + 4 项主体信息 | `docs/legal/` | 执业律师 / 主体 | 待填 |
| 域名 / 备案 / 托管与费用授权 | 外部账号 | 主体 | 待填 |
| `PETACCESS_PUBLIC_API_BASE` | GitHub Repository Variables | 主体 | 待填 |
| 备案、类目、隐私指引、隐私接口审批、审核素材 | 微信后台 | 小程序主体 | 待填 |
| 微信开发者工具 + 真机 | 本机 / 设备 | 主体 | 待填 |

---

## 6. 我不能替你做的（红线）

- 代填 `reviewer`、代做「授权发布」决定（ADR-005 / Master Goal §0.9：AI 不做最终规则裁决）。
- 申请、填写或猜测任何 Key、密钥、AppID、域名、备案号、律师意见。
- 在输入缺失时把 `fallback` 说成真实接入、把 `BLOCKED_EXTERNAL` 写成 `PASS`、把 `development_fixture` 说成已发布真实数据。
- 购买资源、修改 DNS、提交平台审核、代签 Release。

---

## 7. 交接复核命令（先跑一遍，确认状态没漂移）

```bash
# 静态数据集关键字段
node -e "const m=require('./datasets/public-data/manifest.json'); console.log({v:m.dataset_version,status:m.publication_status,commit:m.source_commit,cities:m.supported_cities.map(c=>c.city_id),places:m.coverage_statistics.places,redirects:Object.keys(m.redirects).length,tombstones:m.tombstones.length})"
# 签署基线
node -e "const d=require('./HUMAN_REVIEW_DECISIONS_R2_FINAL.json'); console.log({rev:d.revision,reviewer:d.reviewer,at:d.reviewed_at,rows:d.decisions.length})"
# 小程序 AppID 与上传依赖
node -e "console.log(require('./apps/client-wechat/project.config.json').appid, require.resolve('miniprogram-ci/package.json'))"
# 当前质量门禁
pnpm quality:static
git status --short
```

**状态词表**：`PASS` = 实际执行成功；`BLOCKED_EXTERNAL` = 外部条件缺失；`BLOCKED_HUMAN` = 待人类裁决/授权；`NOT_RUN` = 没跑；`PARTIAL` = 有缺失。
