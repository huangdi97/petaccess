# R1_ACCEPTANCE_MATRIX — v0.3-R1-STATIC-LOCAL-WEB-MINIPROGRAM

状态取值：PASS / FAIL / NOT_VERIFIED / BLOCKED_EXTERNAL / BLOCKED_HUMAN / DEFERRED。
每一条 `PASS` 都有本会话内实际执行的命令与产物，不接受「设计上应该可以」。

| Gate | 内容 | 状态 | 证据 |
|---|---|---|---|
| G00 | 真实仓库接管 | **PASS** | `docs/reports/R1_REMOTE_TRUTH.md`（gh api + dulwich 拉取，master=`58826da`） |
| G01 | 设计母版 + 新 ADR | **PASS** | `docs/architecture/STATIC_LOCAL_MVP_R1.md`；`DECISIONS.md` ADR-032…036（历史 ADR 未改） |
| G02 | 运行 Profile 分离 | **PASS** | `src/static/main-static.ts` vs `src/main.ts`；`vite.static.config.ts`；`tests/web-static/no-backend.test.mjs` 源码+产物扫描 |
| G03 | Repository 重构（静态/个人） | **PASS** | `packages/static-data/src/repository.ts`；`packages/storage-adapters/src/index.ts` |
| G04 | 公共数据 Schema | **PASS** | `packages/static-data/src/types.ts` + `validate.ts`（18 用例含 11 类篡改拒绝） |
| G05 | 数据包生成器 | **PASS** | `tools/dataset-builder/build.mjs` → `datasets/public-data`（9 文件 + manifest + sha256） |
| G06 | 数据校验 / 完整性 | **PASS** | `tools/dataset-validator/validate.mjs`：0 error / 1 warning（fixture 提示） |
| G07 | Python ↔ TS 规则一致性 | **PASS** | `tests/domain-parity`：51/51；期望值由真实 Python 引擎录制 |
| G08 | 本地个人数据 | **PASS** | `tests/local-first/storage.test.mjs`：16/16（CRUD/迁移/损坏/配额/导入导出/清除） |
| G09 | 本地搜索与城市目录 | **PASS** | `tests/static-data/dataset.test.mjs`：排序、no_match、空查询、距离仅真实坐标 |
| G10 | 无地图核心旅程 | **PASS** | 静态站 L0：城市→搜索→列表→场所详情；无任何地图 SDK |
| G11 | 发现 | **PASS** | `screenshots/web-mobile-01-discovery.png` + 验收脚本 `A:` 断言 |
| G12 | 空间 | **PASS** | `A:spaces lists published places`（2 rows）+ `web-mobile-02-spaces.png` |
| G13 | 场所详情 | **PASS** | `A:place detail renders rules` / `web-mobile-03-place.png` |
| G14 | Rule / Reality / Evidence | **PASS** | 场所页分区渲染；`A:place detail shows a source with time` |
| G15 | 宠物管理 | **PASS** | 浏览器：`B:pet profile is created locally` / `B:pet profile survives a reload`（IndexedDB）；小程序：`tests/wechat` 保存与跨实例持久化 |
| G16 | 非养宠用户体验 | **PASS** | 三种查询语境；browse 模式不出个体结论（`no verdict without an animal` 断言） |
| G17 | 共处偏好 | **PASS** | 浏览器：`B:coexistence preference persists`（刷新后仍在）；存储层 16 用例 |
| G18 | 本地观察 | **PASS** | `tests/wechat`：观察保存后不出现在任何公共文件 |
| G19 | 贡献导出 | **PASS** | 白名单断言：无宠物/偏好字段；`delivery_status=EXPORTED_BY_USER`，`not_delivered=true` |
| G20 | 维护者工作台 | **PASS**（命令行路径） | `tools/maintainer/cli.mjs`：import-contributions / validate-candidates / review-registry / build-public-dataset / validate-public-dataset / generate-search-index / publish-dry-run；9 用例全 PASS。**Admin UI 仍未接入 registry 导出**（记为债务 TD-031） |
| G21 | 人工发布治理 | **PASS**（门禁）/ **BLOCKED_HUMAN**（真实数据） | 构建器拒绝无来源与未批准候选；23 条获批候选未获公开发布授权 |
| G22 | Web Static Build | **PASS** | `pnpm build:web:static`：vue-tsc 0 error、vite 产物、数据装配 9 文件哈希校验通过 |
| G23 | Web 无 API 运行 | **PASS** | `tools/static-web/serve.mjs`（/api 一律 404）+ 验收脚本 10/10 PASS，跨域请求 0 |
| G24 | Web 移动端适配 | **PASS** | 390×844 视口截图与断言；桌面 1280×900 截图 |
| G25 | PWA 渐进增强 | **PASS** | `sw.js` + `precache.json`（16 条）；`E:reload while offline still serves the shell` PASS |
| G26 | 微信技术选型 | **PASS** | ADR-036：原生小程序 + TS，共享 domain-core；拒绝 Taro（无法验证包体/首屏） |
| G27 | 微信小程序构建 | **PASS** | `node tools/wechat/build.mjs`：39 文件 / 123.1 KB（shared 75.3、pages 30.7、data 12.5，预算 1900KB） |
| G28 | 微信核心任务 | **PASS**（核心逻辑层） | `tests/wechat`：14/14（搜索、打开、判断、存储、导出、未收录） |
| G29 | 微信本地存储 | **PASS** | fake-wx 下跨仓库实例持久化断言 |
| G30 | 微信分享 | **PASS**（代码路径）/ **NOT_VERIFIED**（真机） | `onShareAppMessage` 仅含 place_id + dataset_version；无私人字段 |
| G31 | 微信地图可选能力 | **DEFERRED** | 本轮 L0 无地图；原生 map 组件未启用、未验证 |
| G32 | 微信真机验收 | **BLOCKED_EXTERNAL** | 无 AppID、无 DevTools、无设备；未把开发者工具预览描述成上线 |
| G33 | 静态部署 Artifact | **PASS**（本地产物） | `artifacts/static-local-r1/{web-dist,wechat-dist,dataset}` |
| G34 | 安全与隐私 | **PASS**（本地范围） | `docs/reports/R1_SECURITY_PRIVACY_REPORT.md`；私有字段递归拒绝、导入校验/回滚、无第三方 SDK |
| G35 | Connected Mode 回归 | **PASS** | `pnpm --filter @petaccess/client-h5 build` 成功（同一命令，产物分块未变形状）；Connected 源码未改 |
| G36 | Agent 视觉复核 | **PASS** | 4 张截图 + `web-acceptance.json` |
| G37 | 用户真人视觉验收 | **PENDING_REVIEW** | 需产品所有者本人查看（`human-review/` 已备） |
| G38 | 平台备案与正式审核 | **BLOCKED_EXTERNAL** | 需主体、类目、备案、AppID |
| G39 | 正式公网发布 | **BLOCKED_HUMAN** | 需托管授权/域名/备案/发布授权 |

## 首发工程硬门禁结论

- 适用核心能力（G00–G21 的命令行路径）：PASS；Admin UI 与 registry 的打通仍是技术债（TD-031），不影响门禁成立。
- Web Static Build + 无 API 核心任务：PASS。
- 微信实际构建 + 核心任务：PASS（逻辑层），渲染层 NOT_VERIFIED。
- 数据真实性与隐私边界：PASS（以「不发布未授权真实数据」的方式）。
- Connected Mode 未被破坏：PASS。
- **未通过/未验证项**：G20 Admin 集成（PARTIAL）、G31 小程序地图（DEFERRED）、
  G32 真机（BLOCKED_EXTERNAL）、G37 真人视觉（PENDING）、G38/G39 平台与发布（BLOCKED）。



