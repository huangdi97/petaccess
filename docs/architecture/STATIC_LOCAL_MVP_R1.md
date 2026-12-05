# STATIC_LOCAL_MVP_R1 — Static-First / Local-First 产品运行架构

> 工作代号：`v0.3-R1-STATIC-LOCAL-WEB-MINIPROGRAM`（不是正式 Release 版本号）
> 基线：`master@58826da21c173b26bdcdc56d336bfcb2c480885a`
> 分支：`feat/static-local-web-miniprogram-r1`
> 覆盖关系：本文件与 ADR-032…ADR-036 对冲突的历史发行要求拥有明确的覆盖效力；
> 历史 ADR-001…ADR-031 不被改写、不被删除。

---

## 1. 为什么改变发行路径

原路径把「完整云端基础设施 → API → Consumer → Android/Windows → 发行」当作唯一通道。
这条通道要求用户（或维护者）具备：可访问的 FastAPI、PostgreSQL、Redis、Celery、
地图 Key、AI Key、注册登录。结果是：**没有一个不依赖服务器的产品入口**，
而产品的核心价值（城市公共空间里的动物准入事实与依据）本身并不需要服务器。

R1 把产品拆成两条**并列、互不冒充**的运行通道：

| 通道 | 数据来源 | 必需外部依赖 | 身份 | 用途 |
|---|---|---|---|---|
| `STATIC_LOCAL_*` | 随包发布的版本化公共数据包 | 无 | 无账号 | 首发：Web + 微信小程序 |
| `CONNECTED_*` | 自建 API + DB | 现有发行门禁（API base/HTTPS/CSP…） | JWT | 保留：预览、协作治理、未来运营 |
| `MAINTAINER_LOCAL` | 本地 registry + 现有 Admin/FastAPI | 本地栈 | 本地 | 数据审核与公共数据包生成 |

Static Mode 不是「后端连不上时退回 mock」。它是**独立的运行 profile**，
有自己的组合根（composition root）、自己的路由、自己的数据来源；
它不启动任何 API 请求、不做 JWT refresh、不做账户检查。

---

## 2. 十一条架构决策（对应母版 §2 要求）

1. **首发平台**：Web（`apps/client-h5` 的 static 组合根）+ 微信小程序（`apps/client-wechat`）。
   Android/Windows 保留为 Connected 通道与未来 Local 扩展，不再是首发门禁。（ADR-032）
2. **首发运行模式**：Local-First。核心任务在无网络、无后端时完成。（ADR-032）
3. **公共数据**：Static-First 发布。人工审核 → registry → 构建器 → 带哈希的版本化数据包。（ADR-033）
4. **身份**：首发无注册、无登录。个人数据在本设备。（ADR-035）
5. **地图**：不是核心门禁。L0 城市目录/列表为一等公民。（§8 / ADR-032）
6. **既有联网架构**：完整保留（`services/api`、`apps/admin`、Connected Consumer）。
7. **Admin**：继续作为维护者本地数据治理工具（MAINTAINER_LOCAL），不是用户端依赖。
8. **用户贡献与公共发布分离**：草稿 → 导出 → 人工送达 → 人工审核 → 发布。（ADR-033）
9. **领域语义不变**：Place → Zone → AccessRule；Rule≠Reality；UNKNOWN≠允许/禁止。
10. **小程序**是重新授权的独立平台适配路径，**不是**恢复旧 uni-app x 工程。（ADR-036）
11. **发行门禁分层**：原有 fail-closed 门禁继续适用于 Connected Mode，不适用于 Static/Local Mode；
    两项检查的分离由运行 profile 实现，而不是删掉原检查。（ADR-032）

---

## 3. 运行 Profile

```
STATIC_LOCAL_WEB        apps/client-h5 (vite.static.config.ts)     —— 首发核心
STATIC_LOCAL_PWA        同上 + manifest/service worker            —— 渐进增强
STATIC_LOCAL_WECHAT     apps/client-wechat (原生小程序)             —— 首发核心渠道
STATIC_LOCAL_DESKTOP    兼容性保留（Tauri + static dataset，未在本轮验收）
STATIC_LOCAL_ANDROID    兼容性保留（同上）
CONNECTED_PREVIEW       现有 H5 + 本地 API（回归保留）
CONNECTED_PRODUCTION    现有发行门禁不变
MAINTAINER_LOCAL        datasets/registry + tools/ + 现有 Admin
```

Profile 是**构建期与运行期都显式**的：
- 构建：`pnpm build:web:static` 与 `pnpm build`（Connected）是两条独立命令，
  静态构建不读取 `PETACCESS_PUBLIC_API_BASE` / `VITE_TAURI_*` / `TENCENT_MAP_KEY` / `AI_API_KEY`。
- 运行：只有 `src/static/main-static.ts` 是 static 入口；它不 import `main.ts`、不 import
  `@petaccess/api-client`、不 import Connected 的 `consumer/repository.ts`。
  该不变量由 `tests/web-static/no-backend.test.mjs` 以源码扫描 + 产物扫描强制。

---

## 4. 仓库结构（本轮实际新增）

```
apps/
  client-h5/            # 既有 canonical Web。新增 src/static/ 组合根 + static.html
  client-wechat/        # 新增：原生微信小程序（TypeScript + WXML/WXSS）
packages/
  domain-core/          # 新增：语言中立领域模型 + 求值器 + AccessAnswer 组合器
  static-data/          # 新增：公共数据契约 / 校验门禁 / 本地搜索 / StaticPublicRepository
  storage-adapters/     # 新增：StorageAdapter + IndexedDB/WeChat + 个人仓库
  rule-spec/ client-core/ api-client/ design-tokens/   # 既有，继续使用
datasets/
  fixtures/dev-registry.json      # 明确虚构的开发夹具（fictional）
  registry/                       # 真实 registry 位置（本轮为空，见 §7）
  public-data/                    # 构建产物（bundle + manifest + hashes）
tools/
  dataset-builder/build.mjs       # registry → 公共投影 → 索引 → manifest → 哈希
  maintainer/cli.mjs              # 维护者闭环：导入贡献 / 校验候选 / 应用具名真人决定 /
                                  # 构建 / 校验 / 重建索引 / 发布 dry-run
  dataset-validator/validate.mjs  # 独立校验（重算 SHA-256，失败即非零退出）
  static-web/assemble.mjs         # dist + dataset 组装（装配前再次校验哈希）
  static-web/serve.mjs            # 零依赖静态服务器，/api 一律 404
tests/
  domain-parity/                  # Python ↔ TypeScript 求值一致性
  static-data/                    # 数据包与搜索
  local-first/                    # 本地存储/迁移/导入导出
  web-static/                     # 静态模式无后端性证明
  wechat/                         # 小程序核心任务（fake wx 环境）
```

`packages/client-core`、`packages/rule-spec` 的能力被复用而不是复制：
RuleSpec JSON Schema、动作/条件/判定枚举、标签词典都没有第二份实现。

---

## 5. 公共数据（Static-First 发布）

**不是第二套业务语义**：数据包是既有领域模型的可发布投影，字段名与 `services/api/app/rulespec/model.py`
一致（snake_case），以便同一份 fixture 同时喂给 Python 与 TypeScript。

```
public-data/
  manifest.json                 schema_version / dataset_version / published_at /
                                minimum_client_version / publication_status /
                                source_commit / supported_cities / coverage_statistics /
                                files[{path,bytes,sha256}] / redirects / tombstones
  cities/index.json
  cities/<city_id>/{places,zones,rules,reality,facilities,sources,evidence,search-index}.json
```

发布门禁（构建器 fail-closed，`tools/dataset-builder/build.mjs`）：
- 规则必须有 `source_id`，且该来源必须存在；没有来源的规则**不进包**。
- 规则必须有**具名真人**审核决定（`APPROVED` / `APPROVED_WITH_NOTE`）；`HOLD` / `REJECTED` / 缺失决定**不进包**。
  Agent 不得代签。
- 未发布（`publishable=false` 或无来源）的现场记录不进包。
- 白名单投影：只输出 §8 允许的字段；`user_id / email / phone / token / jwt / pet / preference /
  private_notes / storage_key` 等私有标识由 `scanForbiddenKeys` 递归拒绝（`owner_email` 这类
  带禁用词段的键同样被拒绝，`source_id` / `place_id` 不受影响）。
- 引用完整性、坐标范围、城市归属、生命周期、枚举合法性、ISO 日期全部校验；任一错误 → 构建失败、不写任何文件。
- 有坐标必须有 `coordinate_source`；**没有真实坐标就写 `null`，禁止编造经纬度**。

完整性：`manifest.files[].sha256` 由构建器对最终字节计算；`tools/dataset-validator/validate.mjs`
重算并比对（哈希不符 = 错误，不是 warning）；`assemble.mjs` 在把数据包复制进 dist 前再校验一次。
**SHA-256 只证明内容完整性，不证明发布者身份** —— 签名链是后续工作，不在本轮虚假声明。

更新策略（本轮实现范围）：静态构建内置数据包；`STATIC_LOCAL_WEB` 不自动联网更新，
`/data` 页面如实显示版本、覆盖与「从未检查更新」。可选远程更新与原子回滚留待 Connected Mode /
后续版本，未实现的不会被描述成已实现。

---

## 6. 规则求值：本地执行且语义不变

`packages/domain-core/src/evaluator.ts` 是 `services/api/app/rulespec/evaluator.py` 的逐语义移植：
动物类别（含 service dog 与 ordinary pet 的分离）、行动、空间（zone 覆盖 place）、时间窗口
（含跨夜）、有效期、条件（义务型 / 阈值型 / 时段型）、例外（必须有来源、状态与有效期）、
冲突检测、未知输入、来源引用。判定顺序与返回 `ApplicabilityResult` 形状与 Python 一致。

**这是对设计 §10「禁止页面自行算 Rule」的精确覆盖（ADR-034）**：
页面仍然不计算规则；计算发生在与服务器共享的确定性领域模块里，两个端消费同一个
`ClientAccessAnswer` 模型。历史约束惩罚的是「每个页面各算一套」，不是「同一套语义在客户端可执行」。

一致性门禁：`tests/domain-parity/` 用 49 个语义用例，由真实 Python 引擎记录期望值
（`record_python_expected.py`），TypeScript 必须逐字段复现。CI 中 Python 侧重新记录并
`git diff --exit-code`，防止「重新录制把分歧写成正确」。

已知范围（诚实声明）：本移植覆盖 `evaluator.py`。`v05_resolver.py`（依赖数据库规则层级、
`EffectiveRuleSet`、法定除外条款、guide-dog safety 等）**未移植**；Connected Mode 继续使用它。
因此本地结论在「多层级法律/管理方规则叠加」的复杂场所可能比服务器更保守（更多 UNKNOWN），
不会更宽松。此差异记录在 `docs/reports/R1_DOMAIN_PARITY.md`。

---

## 7. 真实数据状态（本轮事实，不是目标）

- 历史 pilot：10 个真实上海场所、33 条 RuleCandidate、3 条 ObservationCandidate。
- 人工审核（`HUMAN_REVIEW_DECISIONS_R2_FINAL.json`，reviewer `huangdi97`，2026-09-16）：
  **APPROVED 23 / HOLD 9 / REJECTED 5**。
- 已发布到公共数据包的真实记录：**0 条**。
  原因：23 条获批候选仍在 DB/候选台账中，把它们转成「公开发布」需要 (a) 完整来源清单与权利状态，
  (b) 产品所有者对静态公开发布的明确授权。本轮**不代签、不代发布**。
- 因此 `datasets/registry/` 为空，随包数据是 `publication_status=development_fixture` 的**虚构**夹具，
  客户端在所有界面显式标注「虚构测试数据」。夹具不是真实场所，也不是真实公共数据。

真实数据进入首发包的操作路径（维护者）：候选审核 → 导出 reviewed registry（结构见 §5）
→ `pnpm data:build --registry <path> --publication-status reviewed` → `pnpm data:validate`
→ 重新构建 Web/小程序 → 人工视觉验收 → 发布。

---

## 8. 地图分级（L0 必须成立）

- **L0 城市目录**：完全不依赖地图。城市 → 行政区 → 搜索 → 列表 → 场所详情。
  **本轮实现且为唯一必需层级。**
- **L1 空间点位**：仅在数据包中存在合法来源坐标时，可显示点位与直线距离；
  无底图时明示「简化位置示意，非真实地图」。列表永远是一等功能。
- **L2 Provider Map**：保留现有腾讯 Provider 通路（Connected）。静态构建**不加载需要 Key 的地图 SDK**；
  小程序原生 `map` 组件为可选增强，未启用时返回 L0。

静态数据包不包含任何瓦片、底图或第三方地图数据。

---

## 9. 个人数据与隐私

- 存储：`IndexedDB`（Web）/ `wx.*Storage`（小程序），键空间 `pa:v1:*`，带 `schema_version`。
- 迁移：每次启动校验并降级坏记录；**未来版本号被拒绝重写**（不破坏用户数据）。
- 导出：用户主动触发，包含全部个人数据，不含任何凭据（本来就没有）。
- 导入：schema 校验 + 2MB 上限 + 先备份后替换、失败回滚。
- 贡献导出：白名单字段；文件自带 `not_delivered: true` 与 `delivery_status: EXPORTED_BY_USER`，
  不会把「导出」伪装成「已送达」或「已发布」。
- 公开数据包与个人数据物理隔离（不同文件、不同存储、不同测试断言）。

---

## 10. 微信小程序路线（ADR-036）

选型：**微信原生小程序 + TypeScript**，共享 `domain-core` / `static-data` / `storage-adapters`
（esbuild 打包成 `miniprogram/shared/core.js`），视图层为原生 WXML/WXSS。
拒绝 Taro：本轮无法在真实 DevTools 环境中验证其包体与首屏，而原生方案的构建与运行边界是可测的；
拒绝恢复旧 uni-app x：它是历史参考，不是第二个 canonical consumer。
不使用 `web-view` 包装整站。小程序**不请求任何自建 API**；数据包随代码包（或后续合法静态域名）分发。

---

## 11. 本轮未做的事（明确边界）

- 未做正式公网部署、未购买/绑定域名、未修改 DNS、未备案、未提交小程序审核。
- 未做真实公共数据发布（见 §7）。
- 未实现 PWA 的 Service Worker 离线安装能力（`STATIC_LOCAL_PWA` 为后续项），
  因此「首次加载后断网可刷新」**未验证**，只有「已加载页面内的本地功能可用」由本地栈验证。
- 未实现 Android/Windows Local 模式。
- 未实现远程数据包下载、原子更新与回滚（只有本地构建 + 完整性校验）。
- 未移植 `v05_resolver.py` 的层级/法条语义（见 §6）。

以上每一项都在 `docs/reports/R1_ACCEPTANCE_MATRIX.md` 中以 `NOT_RUN / DEFERRED /
BLOCKED_EXTERNAL` 标注，不写成 PASS。

