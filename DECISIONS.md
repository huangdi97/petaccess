# DECISIONS.md
# Frozen Architecture Decisions

- ADR-001: Product models Access, not Friendliness.
- ADR-002: Core domain = Place → Zone → AccessRule.
- ADR-003: Place identity = platform UUID; map IDs are external refs.
- ADR-004: ObservationClaim never auto-converts to AccessRule.
- ADR-005: Deterministic rule evaluator; LLM only parses/extracts.
- ADR-006: Multi-dimensional Provenance; no core single trust score.
- ADR-007: Client = uni-app x + Vue 3 + TypeScript.
- ADR-008: Map = provider adapter; Tencent first.
- ADR-009: Backend = FastAPI + PostgreSQL/PostGIS + Redis + Celery.
- ADR-010: Admin = Vue 3 + TypeScript + Vite.
- ADR-011: OpenAPI = API contract SSOT.
- ADR-012: No default continuous location history.
- ADR-013: Residential communities = public-space rules only.
- ADR-014: User-selected filtering is neutral; editorial moral ranking is not.
- ADR-015: MVP does not depend on mass social scraping.
- ADR-016: Demo data is synthetic by default.

- ADR-017: Place.location is a denormalized geography(Point,4326) representative
  point synced by app logic; all authoritative geometry lives in place_geometry
  (Point/LineString/Polygon/MultiPolygon). Context: nearby queries need an
  indexed point without polygon centroid ambiguity. Status: accepted.
- ADR-018: Client = uni-app x source (apps/client, HBuilderX-built, all five
  targets) + platform-neutral @petaccess/client-core (shared business logic) +
  @petaccess/client-h5 Vite app as the locally verifiable H5 vehicle for
  G07/G17. Context: uni-app x has no npm CLI build path (no vite-uts branch,
  HBuilderX-only), and HBuilderX cannot be installed headlessly (BLOCKER B-01).
  The H5 app reuses the identical core; no business logic duplicated. Status: accepted.
- ADR-019: SQLAlchemy String columns store enum values; DB reads return plain
  str, so role/status comparisons use str values. response_models coerce back
  to enums at the API boundary. Status: accepted.

任何重大变更追加正式 ADR：
- Context
- Decision
- Alternatives
- Evidence
- Migration impact
- Status

- ADR-020: 分层 Animal Scope 与 RuleException（SG-REAL-01）。Context: 现实法规
  常在同一句中"广范围管制 + 窄范围豁免"（如《上海市养犬管理条例》第23条禁止犬只
  进入商场，但书豁免导盲犬）。把豁免建成第二条独立规则时，resolver 看到同层两条
  规则按最严合成，工作犬被错误禁止；且 dog（生物学范围）与 ordinary_pet（语义
  范围）混用导致猫/其他动物被法规误覆盖。Decision: (1) Rule 的 animal_scope 沿用
  五值枚举，语义固定：dog/cat=生物学范围；service_dog=以用户声明的 working/
  in_training 角色为准（永不从照片/AI 推断，design #19）；ordinary_pet=宠物一般
  性条款，自动不约束服务犬角色。(2) 新增 RuleException（rule_id, animal_scope,
  effect, source_id NOT NULL, status, effective_from/to）：异常挂在 base rule 上，
  scope 匹配该异常声明的范围、窗口内、status=current、有 source 才生效；生效时
  替代 base rule 参与合成并给出解释步骤；窗口过期/withdrawn/superseded 自动回落
  base 规则；无 source 的异常永不生效；多条匹配异常效果冲突时 REVIEW_REQUIRED，
  绝不猜测。(3) 不写死 service_dog 分支——机制对任意 (scope, effect) 组合通用。
  (4) Guide dog 不引入新枚举：= service_dog + service_role=working（用户声明）。
  (5) Observation 永不参与 normative resolver（ADR-004 不变）。Alternatives:
  独立 allowed 规则（R1 现状建模，无法表达"豁免自本条"，同层冲突静默被吞）；
  evaluator 加 service_dog if（硬编码，违背通用性要求）；LEGAL 层互斥优先级
  （改 resolver 语义，影响面最大）。Evidence: docs/reality_audit/real_pilot_01
  resolver 探针：烘焙工坊/港汇/西岸导盲犬被禁止；smoke 测试六场景全过。
  Migration impact: additive（rule_exception 表 a7f3c2d91e04）；既有独立
  service_dog allowed 规则继续合法，可与 exception 并存。Status: accepted.

- ADR-021: EvidenceStrength 是描述性采集姿态枚举，不是可信度评分。Context:
  S7 要求区分证据获取方式（官方直抓/现场取证/可靠转述/搜索摘要/用户提交/社媒
  线索），但 ADR-006 禁止核心可信度单一评分。Decision: 六值枚举存于
  source_artifact.evidence_strength，由 collector_type + source_type +
  directness 确定性映射（strength_for_artifact），无聚合、无加权、无数值。
  SEARCH_SNIPPET/SOCIAL_LEAD 证据的候选在 Pre-Publish Validation 被硬性拦截，
  强制先完成 Evidence Repair。Status: accepted.

- ADR-022: Pre-Publish Validation 是发布边界的六项硬门（S8）。Context: R1 试点
  证明"先修系统再扩量"需要机器可执行的发布前置检查。Decision: publish() 前依次
  检查 evidence（bundle/media 锚可追溯）、place match、schema support、
  unresolved conflict（同源同位同 scope/action 的效果变更按 supersession 自动
  解决并留痕；跨来源冲突必须人工解决）、freshness（≤STALE_DAYS）、data license
  （lead-only/不存储证据不得发布）。任一失败抛稳定错误码，永不静默降级。
  Status: accepted.

- ADR-023: `mandatory_level` 是一等公民，法定约束不得被低层静默放宽
  （BLK-LAYER-02）。Context: `AccessRule` 无 `mandatory_level` 列，而
  `v05_resolver.py` 的 `legal_mandatory` 分支要求 `mandatory_level == "mandatory"`，
  故 DB 来源的 LEGAL 规则永远进不了该分支，且在合成 effect 时被排除在
  `governing` 之外。后果：运营方 `allowed` 规则可覆盖《上海市养犬管理条例》
  第二十三条的法定禁止——R1 试点的 13 项回归夹具同样不带该字段，因此测试无法
  暴露。Decision:
  (1) 词表收敛为 `mandatory | advisory | operator_discretion`（`MandatoryLevel`），
      旧值 `discretionary` 仅在读入时归一化为 `operator_discretion`
      （`normalize_mandatory_level`），不再作为新写入的合法值。
  (2) `AccessRule` 与 `RuleCandidate` 各增 `mandatory_level`（nullable, String(20)，
      带 CHECK 约束），publish() 逐字透传，绝不默认填充。
  (3) 语义：只有 `rule_layer=LEGAL` 且 `mandatory_level=mandatory` 的规则才是
      resolver 地板；`NULL` **永不**被读作 mandatory（unknown ≠ binding）。
  (4) 地板同时覆盖禁令与条件：mandatory legal `prohibited` 不可被下层
      `allowed/conditional` 放宽；mandatory legal `conditional` 的义务不可被下层
      `allowed` 抹去（effect 至少保持 `conditional`）。下层仍可更严格
      （`prohibited` 永远优先）。
  (5) 发布边界（Pre-Publish Validation 第 4b 项）拒绝 `rule_layer=LEGAL` 而未声明
      `mandatory_level` 的候选（错误码 `legal_requires_mandatory_level`），未知取值
      拒绝（`schema_unsupported`）——机器不猜。
  (6) 同步面：API（`RuleOut/RuleIn`、`CandidateIn`、`/admin/candidates/{id}/
      mandatory-level`、publish 响应）、Admin、PetAccessJSON（dump/load 校验 +
      LEGAL 必须声明）、audit（candidate.create / publish / set_mandatory_level 的
      before/after 均含该字段）、ingest 与 review register（由 layer 确定性映射，
      LEGAL→mandatory，其余→operator_discretion，可逐行覆盖）。
  Alternatives: 保持现状并登记为已知限制（被用户明确否决——不得带已知正确性缺陷
  发布）；在 resolver 内对 LEGAL 规则硬编码默认 mandatory（猜测，违背
  "unknown ≠ allowed/prohibited"，且会把 advisory 法规误升为强制）；只加列不加
  门禁（缺口可再次静默出现）。Evidence:
  `tests/unit/test_mandatory_level.py`（22 项：词表/归一化/列与约束存在性/地板
  语义/门禁/迁移回填幂等/性质不变量）、`tests/integration/test_mandatory_level.py`
  （真实 DB 的 effective-rules 地板）、`test_publish_layer_integrity.py` F2 由
  "open" 改为 fixed。Migration impact: additive（`e3b7a1c4f920`）；两列 nullable，
  回填仅填 NULL（LEGAL→mandatory，其余已知层→operator_discretion，遗留 NULL 层保持
  NULL），归一化 `discretionary`，重复执行为 no-op。Status: accepted.

- ADR-024: 手写迁移必须用 `op.f()` 声明字面约束名；登记表与库必须发布前一致
  （ENV-01 解除轮次）。Context: 依赖栈就绪后第一次真实跑迁移与全量测试，立刻暴露
  两类问题。(a) 4 个手写迁移把已带前缀的名字传给 `op.create_check_constraint` /
  `sa.CheckConstraint`，命名约定 `ck_%(table_name)s_%(constraint_name)s` 二次加前缀，
  产生 `ck_access_rule_ck_access_rule_mandatory_level` 等 7 个双前缀约束，跨 4 张表；
  与 `metadata.create_all` 建库的命名发散，且 `downgrade()` 直接失败（实测
  `constraint "ck_rule_candidate_mandatory_level" does not exist`）。
  (b) 33 条真实候选在 `rule_candidate.rule_layer` 列存在前入库，取了
  `server_default='OPERATOR_POLICY'`，而入库脚本按 manifest 幂等跳过已存在候选，
  重跑不校正 ⇒ 登记表声明 16 条 LEGAL，库中全为 OPERATOR_POLICY ⇒ 发布将把
  16 条法定规则静默降级为运营方政策（ADR-023 的静默降级，经陈旧数据到达）。
  Decision:
  (1) 手写迁移一律用 `op.f("<最终名>")` 包裹 `create/drop_constraint` 与
      `CheckConstraint(name=...)`，与自动生成迁移保持一致；
  (2) 已受影响的库由幂等修复迁移 `f4c9d2e7a831` 原地重命名（只改名字，
      同时存在性判定 ⇒ 全新库为 no-op）；
  (3) `publish_reviewed_r1.py` 预检增加**登记表↔库一致性**校验：`rule_layer` 或
      `mandatory_level` 任一不一致即硬拒绝；`--execute` 必须能读到库状态；
      发布后同时校验 `rule_layer` 与 `mandatory_level`；
  (4) `backfill_candidate_rule_layer.py` 扩展为同时校正 `mandatory_level`，
      全部经 live API 写入以留审计；
  (5) 修正 `RuleIn` 缺遗留值归一化：抽出共享注解类型
      `NormalizedMandatoryLevel`（`Annotated[MandatoryLevel, BeforeValidator(...)]`），
      读写路径共用同一词表。
  Evidence: 全量 `pytest` **319 passed / 0 failed**；`alembic` up/down/up 往返通过；
  修复后 `REMAINING DOUBLE-PREFIXED: 0`；33 条候选层级/规范力与登记表一致
  （LEGAL/mandatory 16，`LEGAL` 缺 level = 0）；Playwright **14 passed**；
  新增 8 个预检守卫单测 + 5 个 `/extras` 集成测试。
  Migration impact: additive（`f4c9d2e7a831`，仅重命名约束）；无数据变更。
  Status: accepted.


---

## ADR-025 — 源忠实动物范围：本体父关系不得扩张法律效力

- Context: `《上海市养犬管理条例》第二十三条` 禁止犬只进入商场，但书为
  「盲人携带导盲犬的，不受本条规定的限制」。旧模型按 ADR-020 的理由
  （"导盲犬 is-a 服务犬 + service_role=working"）把该但书存成
  `animal_scope='service_dog'`，于是存储行声称**所有**服务犬都不受法定禁止约束。
  这是把**本体关系当法律论证**。同时 `allowed/prohibited/conditional` 也无法表达
  「该但书为窄主体移除基础禁止」（豁免/但书）与「场所负有积极便利义务」
  （《无障碍环境建设法》第46条「提供便利」），把义务塞进 `allowed` 会把义务抬成无条件许可。
- Decision:
  (1) 新增精确分类 `AnimalRole`
      （`ORDINARY_DOG` / `GUIDE_DOG` / `HEARING_DOG` / `ASSISTANCE_DOG` /
      `OTHER_SERVICE_DOG` / `POLICE_DOG` / `MILITARY_WORKING_DOG`）；
      `POLICE_DOG` 与 `MILITARY_WORKING_DOG` **不属于**服务犬（不辅助残障人士）。
  (2) 新增 `source_scope_exact` / `subject_scope_normalized` / `normalization_type`
      （`exact` | `parent_group_for_query_only` | `legal_interpretation_required`）。
      **只有 `exact` 才赋予法律效力**；裸 `service_dog`（无归一化）不产生任何效力。
      本体父关系**仅**用于查询侧扩张（搜索 / 分类 / UI 分组）。
  (3) 新增 `NormativeEffect`
      （`permission` / `prohibition` / `conditional_permission` /
      `exempt_from_prohibition` / `facilitation_required`）与 `HolderScope`
      （`any_handler` / `person_with_disability`），作为 `RuleEffect` 旁挂的规范层；
      `NORMATIVE_TO_EFFECT` 把 `facilitation_required` 降为 `conditional`，**绝不降为 `allowed`**。
  (4) resolver 新增 optional `declared_role`：用户声明"我是助听犬"时不做查询扩张，
      因此**助听犬不继承导盲犬但书**；未声明时仍扩张（"找出可能适用的规则"）。
  (5) 迁移 `a2d5e8b91c47` additive；回填**保守且绝不扩张**：`dog`/`ordinary_pet` → `exact`，
      `service_dog` → NULL + `legal_interpretation_required`（正是那个未证成的泛化，
      在人工重新建模前不生效）。
  (6) 不变量（测试固定）：
      `ONTOLOGY_PARENT_RELATIONSHIP MUST_NOT IMPLY_LEGAL_SCOPE_EXPANSION`。
- Evidence: `tests/unit/test_animal_scope.py`（19 例 + 2 property 各 300 例）；
  `tests/unit/test_rule_exceptions.py`、`tests/integration/test_rule_exceptions.py`；
  全量 `pytest` 349 passed / 0 failed；`ruff` / `mypy` / ESLint / Prettier / 两端 build / E2E 16 passed。
- Migration impact: `a2d5e8b91c47`（additive）+ 修复迁移 `c1f7a3e8d502`
  （补 `rule_exception` 漏列）+ `d4a8b2f6c903`（`policy_template_rule` 补 scope 列）。
- Status: accepted.

## ADR-026 — 已应用迁移被后补修改 ⇒ 必须用幂等修复迁移，且迁移必须可重入

- Context: 2026-09-15 接管时实测：`alembic_version` 已到 `a2d5e8b91c47`，但
  `access_rule` / `rule_candidate` 有 ADR-025 的 5 个 scope 列，`rule_exception` **没有**。
  根因：该迁移先在两张表上被应用（打上版本号），之后才把 `rule_exception` 补进同一个文件，
  而 Alembic 不会重跑已应用的 revision。后果是任何读 `RuleException` 的路径直接
  `UndefinedColumn`，一次性打红 10 个测试，而版本表看起来完全健康。
- Decision:
  (1) **不修改已应用的迁移**（会重演同一缺陷），而是新增幂等修复迁移 `c1f7a3e8d502`：
      逐列做存在性判定后再 `add_column`，逐约束判定后再 `create_check_constraint`，
      回填语句全部以 `... IS NULL` 守卫 ⇒ 全新库为 no-op、旧库补齐。
  (2) 手写迁移一律使用 `op.f()` 显式约束名（沿用 ADR-024），避免命名约定二次加前缀。
  (3) 迁移的 `upgrade()` 必须具备**可重入性**：任何 `add/drop` 前先 inspect，
      使"部分应用"不再可能静默存在。
- Evidence: `c1f7a3e8d502` 后实测 `rule_exception` 16 列 / 8 约束齐备；
  `alembic upgrade head` → `d4a8b2f6c903`；全量 `pytest` 349 passed。
- Migration impact: additive；不改数据语义。
- Status: accepted.

## ADR-027 — Consumer UX Baseline v1：首页是 Decision Home，地图是一级 Tab

- Context: `UI_CORE_CLOSURE_REPORT.md` 的页面级交付真实存在，但首页实现是 **Map Home**
  （`view` 默认 `map`），与冻结方向「Search-first / 首页不是 Map-first / 首页是 Decision Home」
  直接冲突；地图也没有独立路由。同时 `PlaceView` 的分区结论、核验范围等语义
  需要一个统一的入口把「已核验 / 待核实」讲清楚。
- Decision:
  (1) 首页改为 **Decision Home**（`apps/client-h5/src/views/HomeView.vue` 重写）：
      覆盖范围头 → 「去之前，查清规则」→ 搜索框 → 三个查询视角
      （`看场所规则` 默认 / `携带动物` / `共处偏好`）→ 最近查看 → 类别 → 附近已核验 / 规则待核实
      → 贡献降级为页脚。
  (2) 地图前移为 `views/MapView.vue` 并新增一级路由 `/map`；底部导航
      `首页 / 地图 / 贡献 / 我的`。
  (3) 六项修正：核验范围精确到「动物 · 区域」；`待核实场所` → `规则待核实`；
      状态中性（不大面积绿）；条件表述为「进入前需满足」；每条答案带「为什么？」；
      贡献降低视觉优先级。
  (4) `UNKNOWN ≠ ALLOWED` 与「规则待核实」的语义在页面**前置声明**，不依赖数据是否加载成功。
  (5) 消费端接通 ADR-025：`ActivePet.declared_role` → `client.effectiveRules(declared_role)`
      → resolver 不扩张查询。
  (6) `贡献` 可无场所打开（Tab 需要），此时**不猜场所**，显式要求先选定。
- Evidence: E2E 16 passed（含 3 个新增 Consumer UX 用例）；H5/Admin build、ESLint 0、
  Prettier、vue-tsc 0；`pytest` 349 passed。
- Migration impact: 无（前端 + `client-core` 类型）。
- Status: accepted.

## ADR-028 — Reality Layer：观察事实经人工裁决成为消费端可见声明，AI 永不写 reality_decision

- Context: v0.9-R1 需要把「现实观察」（动物在场、工作人员反应、设施状态）与
  规则（place → zone → access_rule）分开呈现，但项目此前只有规则面，观察只能
  以 ObservationClaim 存在且 ADR-004 禁止其自动转规则。消费端「现实怎么样」没有
  独立、可展示、带时效的答案模型。
- Decision:
  (1) 新增四张表（`reality_candidate` / `observed_presence` /
      `staff_response_observation` / `animal_facility`，迁移 `2c7ea6ca8e30`，
      additive-only）：candidate 是待审队列（AI 可产出，`DERIVED_AI_ONLY`），
      发布表只承载人工 VERIFIED 声明，三者共用 Evidence + Review + Freshness 姿态。
  (2) **reality_decision 只允许人类写入**（MODERATOR 角色端点为唯一入口，
      reviewer/decided_at 落库 + `reality.decision` 审计）；VERIFIED /
      VERIFIED_WITH_NOTE 才发布 claim，HOLD / REJECTED 不发布。
  (3) 新鲜度是一等事实：`reality_summary.freshness_for` 按显式阈值分桶
      （7/30/90/365 天），过期事实绝不呈现为「近期」；`FRESH→fresh` 等在
      API 边界映射为枚举存入。
  (4) 摘要词汇冷冻：空记录 = `INSUFFICIENT_OBSERVATION ≠ 没有动物`；
      单次观察永不上升为「经常/高频」（需要多来源阈值，未定义前只报计数与
      last-seen）；存在未人工核验记录时摘要降级 `INSUFFICIENT_OBSERVATION`。
  (5) 工作人员身份永不暴露：`staff_response_observation` 只存 `actor_role`。
  (6) Observation ≠ Rule（ADR-004 不变）：reality 表永不写入 evaluator 输入。
- Alternatives: 复用 ObservationClaim + 元数据补时效；直接在 place 上加观察枚举列。
  前者语义混用（claim 是用户声明的争议可撤销事实，非可发布的核验声明）、后者
  使「观察」退化为属性、两者都无法表达「谁核验的、何时核验、新鲜度如何」。
- Evidence: `tests/test_reality_summary.py`（新鲜度边界、摘要状态机、
  人为裁决红线）；`pytest` 28 passed；`ruff` / `mypy` 0 errors。
- Migration impact: additive（`2c7ea6ca8e30`，4 表 + FK + 索引，downgrade 完整）。
- Status: accepted.

---

## ADR-029 — 统一消费快照：CoexistenceSnapshot 是 Home/Search/Map/Place 的唯一聚合，
  Divergence 只描述差异、永不改写规则与现实

- Context: v0.9-R1 消费端必须同时呈现规则面（AccessAnswer）与现实面
  （RealityAnswer）。若每个页面各自调用两个端点再自行拼装，会出现两类漂移：
  (a) 同一状态在 Home、Map、Place 被三套话术描述；(b) 页面「自己算」规则结论
  （AGENTS 红线「禁止页面自行算 Rule」）。此外「规则说禁止但现场有动物」这类
  跨层差异此前没有统一词汇，页面只能各自发明。
- Decision:
  (1) 新增 `app/services/coexistence_snapshot.py`：纯函数 `build_coexistence_snapshot`
      把 RuleAnswer + RealityAnswer + StaffResponseSummary + FacilitySummary +
      RuleRealityDivergence + EvidenceSummary 装进一个不可变快照（含 version 字段）；
      `to_plain` 负责 JSON 安全序列化。Home / Search / Map / Place 一律消费
      `POST /api/v1/places/{id}/coexistence` 这一端点，禁止各自重新计算。
  (2) 新增 `app/services/rule_reality_divergence.py`：六状态词汇冷冻
      （RULE_REALITY_ALIGNED / RULE_PROHIBITS_BUT_OBSERVED /
      RULE_ALLOWS_BUT_NO_RECENT_RECORD / RULE_UNKNOWN_BUT_OBSERVED /
      RULE_CONDITIONAL_AND_OBSERVED / INSUFFICIENT_DATA）。Divergence **只描述
      差异**：它从 rule_answer/reality_answer 派生、echo 输入、绝不修改任何一层；
      NO_RECENT_RECORD 一律带「≠ 没有动物」措辞；UNKNOWN 规则 + 观察到 =
      RULE_UNKNOWN_BUT_OBSERVED，绝不转成允许/禁止；DISPUTED / 未核验 → INSUFFICIENT_DATA。
  (3) 现实贡献独立于规则贡献：新增 `POST /api/v1/places/{id}/reality/contributions`
      （登录即可，不要求 MODERATOR），三条结构化分支
      （observed_presence / staff_response / animal_facility）落成 REVIEW_PENDING
      候选，`verification_status=UNVERIFIED`，`reality_decision` 保持空 —— AI 永不写。
  (4) Admin 侧 Reality 三页面（Dashboard / CandidateQueue / Claims）直连既有
      `/admin/reality/*` 端点；候选裁决唯一入口是人工决策端点。
- Alternatives: 让每个页面自行组合 AccessAnswer + RealityAnswer（拒绝：页面再解释
  一次状态就多一份无审查解释）；把 Divergence 并入 RealitySummary（拒绝：Divergence
  是规则×现实的双层关系，不属于任何一层）；贡献直接写发布表（拒绝：违反 ADR-028
  人工裁决纪律）。
- Evidence: `services/api/tests/test_rule_reality_divergence.py`（37 用例：六状态
  全可达 + 24 组笛卡尔积完备且确定性 + 红线）；`test_coexistence_snapshot.py`
  （10 用例：六合一捆绑、to_plain JSON 安全、Divergence 只描述）；本会话非 DB
  门禁：pytest 75 passed / ruff 全绿 / mypy 96 files 0 errors / H5·Admin
  vue-tsc + build 通过（全量 DB 回归待 Docker 恢复后执行，见
  `docs/reality/TEST_TREE_INVENTORY.md`）。
- Migration impact: 无（纯代码 + 既有 Reality 表）。
- Status: accepted.

---

## ADR-031 — DEV_FIXTURE_MODE：演示数据只服务于开发/测试/视觉，生产必 fail-closed

- Context: M2 的 Home/Search 成品化需要“有数据状态”可看，而 v0.2.0 禁止在
  生产库 seed 假场所（M2 Goal §40）。需要一个与生产数据严格隔离的演示数据通道。
- Decision:
  (1) 新增 `app/services/dev_fixture.py`：小且明确虚构的演示数据集（名称带
      「·演示」），从 API 层直接返回，绝不写入 Postgres（无 DB seed）。
  (2) 激活条件三要件同时成立才生效：环境变量 `DEV_FIXTURE_MODE` 为真、且
      `APP_ENV` 非 production/prod/staging、且数据库角色非 PRODUCTION
      （`classify_database_name`）。任一失败 ⇒ 强制 OFF（fail-closed）。
  (3) 生产构建必须 fail closed：即使用户误设环境变量，生产也永远收不到
      fixture 载荷。`tests/isolation/test_production_fail_closed.py` 固化该不变量。
- Alternatives: 启动时 seed 演示场所（拒绝：违反 §40 生产不自动 seed 假数据）；
  纯前端 mock（拒绝：绕过真实 API contract，视觉回归将不再等于真实契约）。
- Evidence: `tests/isolation/test_production_fail_closed.py`；visual 基线
  home-fixture / search-fixture 基于该通道渲染。
- Migration impact: 无（纯代码 + 环境变量开关）。
- Status: accepted.

---

## ADR-032 — R1 发行路径：Web + 微信小程序首发，Local-First 为默认运行模式

- Context: 历史发行链（ADR-007 客户端、ADR-009 后端、Release fail-closed 门禁）把
  「可访问的自建 FastAPI + PostgreSQL + Redis + Celery + 地图/AI Key + 登录」当作
  用户使用核心功能的前提。结果是产品没有任何不依赖服务器的入口，而核心价值
  （城市公共空间动物准入事实与依据）并不需要服务器。母版 R1 正式调整发行路径。
- Decision:
  (1) 首发渠道 = Web（`STATIC_LOCAL_WEB`）+ 微信小程序（`STATIC_LOCAL_WECHAT`）。
  (2) 首发默认运行模式 = Local-First；核心任务在无后端、无网络、无登录、无地图 Key 时完成。
  (3) 运行 profile 成为显式参数：`STATIC_LOCAL_*` / `CONNECTED_*` / `MAINTAINER_LOCAL`。
      构建与入口分离（`build:web:static` vs `build`；`src/static/main-static.ts` vs `src/main.ts`）。
  (4) 原有 Connected 发行门禁**不删除**：它继续对 `CONNECTED_*` 生效；
      零服务器目标通过分离 profile 实现，而不是通过弱化门禁实现。
  (5) 禁止「后端失败 → 静默切换到 mock」；Connected 的失败必须真实呈现。
- Coverage: 对 ADR-007（首发客户端形态）与 ADR-009（后端为必需运行前提）在**发行通道**含义上的覆盖；
  两者作为 Connected Mode 架构继续有效。
- Alternatives: 只做 PWA 单端（拒绝：微信渠道是首发要求）；保留 Android/Windows 首发（拒绝：
  它把移动端体验绑在服务器与构建链上，无法先验证需求）。
- Evidence: `docs/architecture/STATIC_LOCAL_MVP_R1.md` §2/§3；
  `tests/web-static/no-backend.test.mjs`（源码 + 产物双重扫描）；静态构建与无 API 运行报告。
- Migration impact: 无（新增 profile 与入口，既有构建命令与 CI 不变）。
- Status: accepted.

## ADR-033 — Static-First 公共数据：版本化数据包 + 具名真人审核 + 白名单投影

- Context: 客户端要离线判定，就必须携带「可发布的事实」，而不是携带一个 API 客户端。
  同时平台不允许把未审核候选、私人数据或未授权媒体发布出去。
- Decision:
  (1) 公共数据以**版本化静态包**分发：`manifest.json`（schema/dataset version、coverage、
      每文件 bytes+sha256）+ 按城市分文件；客户端按城市加载，不解析全国数据。
  (2) 数据包是既有领域模型（Place/Zone/Rule/Reality/Source/Evidence）的**可发布投影**，
      字段名与 `rulespec/model.py` 一致，不引入第二套语义。
  (3) 发布门禁 fail-closed：规则必须有来源，必须有**具名真人**决定（APPROVED/APPROVED_WITH_NOTE）；
      HOLD/REJECTED/无决定不进包；未发布现实记录不进包；白名单投影 + 私有字段递归拒绝。
  (4) 无真实坐标即 `location: null`；有坐标必须声明 `coordinate_source`。
  (5) SHA-256 仅用于内容完整性，不声称证明发布者身份；可信发布链/签名是后续工作。
  (6) 用户贡献与公共发布分离：本地草稿 → 用户导出 → 人工送达 → 人工审核 → 发布。
      「导出」不等于「送达」，更不等于「已发布」。
- Alternatives: 客户端直接调 API（拒绝：破坏离线）；打包数据库导出（拒绝：私有字段与审核状态不可控）；
  哈希即信任（拒绝：与包内容一起被篡改时无法自证）。
- Evidence: `packages/static-data/src/validate.ts`、`tools/dataset-builder/build.mjs`、
  `tools/dataset-validator/validate.mjs`、`tests/static-data/dataset.test.mjs`（18 用例，
  含 11 类篡改拒绝）；`datasets/public-data/build-report.json`（8 条规则中 2 条 HOLD/REJECTED 被拒发）。
- Migration impact: 无（新增包格式与工具；既有 DB/Admin 不变）。
- Status: accepted.

## ADR-034 — 客户端确定性规则求值（对设计 §10 的精确覆盖）

- Context: 设计 §10 规定「禁止页面自行算 Rule」，历史实现因此把 Rule 判定完全放在服务器
  （`packages/client-core/src/modes/query.ts` 明确删掉了客户端 `evaluatePlace` 合成器）。
  R1 要求离线可用，本地必须能给出个体结论。
- Decision:
  (1) 规则计算发生在**与服务器共享的确定性领域模块**（`packages/domain-core`），
      不是发生在页面里。页面继续只消费统一 `ClientAccessAnswer` 模型。
  (2) 移植对象是 `rulespec/evaluator.py`，语义逐条一致（含 service dog 分离、zone 覆盖 place、
      义务/阈值/时段条件、例外须有来源、冲突、未知输入、来源引用）。
  (3) 一致性由 `tests/domain-parity/` 强制：49 个语义用例，期望值由真实 Python 引擎录制，
      TS 必须逐字段复现；CI 中 Python 重新录制后 `git diff --exit-code`。
  (4) 未移植的 `v05_resolver.py`（规则层级/法条/guide-dog safety 等）继续服务 Connected Mode；
      本地引擎在复杂叠加场景下**只可能更保守（更多 UNKNOWN）**，不会更宽松。范围差异必须公示。
  (5) UNKNOWN 永不渲染为 allowed/prohibited；CONFLICT 不产出裁定，只报冲突。
- Coverage: 覆盖 ADR-005 关于「判定只能在服务端发生」的实现路径含义；ADR-005 的核心
  「确定性求值、LLM 不裁决」保持不变并因本地执行而更严格。
- Alternatives: 只移植 allowed/prohibited（拒绝：丢失条件、例外、冲突语义）；
  Python WASM（拒绝：小程序环境不可验证的重型依赖）。
- Evidence: `packages/domain-core/src/evaluator.ts`、`tests/domain-parity/`（51 tests 全 PASS）、
  `docs/reports/R1_DOMAIN_PARITY.md`。
- Migration impact: 无（服务器引擎保留，作为参考实现与 Connected 通路）。
- Status: accepted.

## ADR-035 — 首发身份模型：无账号、无登录、个人数据在本设备

- Context: 既有 Consumer 的宠物/收藏/贡献全部依赖 JWT（`pa_token`）与远程 CRUD，
  因此「不注册就能用」在原架构下不可能。
- Decision:
  (1) 首发不要求注册/登录；不请求手机号、微信登录、OpenID/UnionID、头像授权、后台定位。
  (2) 个人数据（宠物、偏好、收藏、历史、私人观察、贡献草稿）保存在本设备：
      Web 用 IndexedDB，小程序用 `wx.*Storage`；命名空间 `pa:v1:*`，带 schema 版本与迁移。
  (3) 不把本地存储描述成云备份，不承诺跨设备同步；清除浏览器/微信缓存可能丢失数据，必须明确提示。
  (4) 导出由用户主动触发；导出前说明数据类别；贡献导出使用白名单字段，绝不包含宠物/偏好/历史。
  (5) Connected Mode 继续使用 JWT 与远程账户；两条通道不共享凭据，也不互相降级。
- Alternatives: 匿名账户 + 云同步（拒绝：需要服务器与隐私合规面）；「先用后登录」再迁移
  （拒绝：本轮无跨设备需求，迁移会引入未验证的数据合并语义）。
- Evidence: `packages/storage-adapters/src/index.ts`、`tests/local-first/storage.test.mjs`（16 用例）、
  静态 Web 与小程序均无登录入口（源码扫描）。
- Migration impact: 无（Connected 的 session 逻辑未改动）。
- Status: accepted.

## ADR-036 — 静态渠道 IA 与小程序平台授权（独立适配，不复用旧 uni-app x）

- Context: Connected Consumer 的冻结 IA 是「首页 / 地图 / 贡献 / 我的」（ADR-027）。
  R1 母版为静态渠道建议「发现 / 空间 / 记录 / 宠物 / 我的」，并要求明确 ADR 与路由追踪。
  同时历史 uni-app x 工程曾被当作 canonical client，需要重新授权边界。
- Decision:
  (1) 静态渠道采用「发现 / 空间 / 记录 / 宠物 / 我的」（`src/static/router-static.ts`）。
      Connected 渠道**保持**其冻结 IA，两者并存、互不冒充；统一为一个视图层是后续工作（记为债务 TD）。
  (2) IA 差异的理由：地图不再是入口（L0 城市目录），而「记录/宠物」是本地一等公民；
      用户不再需要「贡献」作为第二个入口（贡献从场所页与记录页发起）。
  (3) 微信小程序为**重新授权的独立平台适配**：原生小程序 + TypeScript，共享 domain-core /
      static-data / storage-adapters；不恢复旧 uni-app x 组件，不使用 web-view 包装整站。
  (4) 小程序不请求自建 API；数据随包（或后续合法静态域名）；分享只带 `place_id`
      与可选 `dataset_version`，不带任何私人数据。
- Alternatives: 复用 Connected IA（拒绝：地图/贡献入口在无地图、无账号下无意义）；
  合并双 UI（拒绝：本轮无法验证统一后的回归面）；Taro（拒绝：包体/首屏无法在本轮环境验证）。
- Evidence: `apps/client-h5/src/static/router-static.ts`、`apps/client-wechat/`、
  路由追踪矩阵见 `docs/reports/R1_WEB_RUNTIME_REPORT.md` §2 与 `R1_WECHAT_RUNTIME_REPORT.md` §2。
- Migration impact: 无（Connected 路由未改动；新增 TD 记录双 UI 统一债务）。
- Status: accepted.

## ADR-037 — 静态渠道的分区查询和城市浏览（2026-12-15）

- 本条更新 ADR-036 的静态导航约定。H5 手机端使用「首页 / 地图 / 贡献 / 我的」，桌面侧栏另设搜索。原生小程序使用「首页 / 区域 / 贡献 / 我的」。保留旧记录路由和本地宠物档案，Connected 入口与后端接口维持原状。
- 首页区分浏览公开规定、避开普通犬、携宠出行与服务犬查询。避开模式只筛出匹配行为和区域的明确禁止规则。允许、有条件、明确禁止、冲突、资料不足均从现有确定性求值器取得。现场记录独立展示，不能据此保证某处没有动物。
- 静态 H5 只为标注为开发样例的虚构城市和样例坐标绘制示意点。缺坐标的场所继续出现在列表中。深圳按已收录行政区浏览，小程序提供区域列表。无定位调用、轨迹或第三方地图密钥。后续街道地图接入仍走 Provider 与适配器。
- 贡献保存在本设备，沿用导出、核验和争议机制。没有新增自动发布路径。数据模型、迁移与授权边界均不变。
- 参见 `apps/client-h5/src/static/listing.ts`、`demo-map.ts`、`apps/client-wechat/src/core/state.ts`、`tests/web-static/guide.test.mjs`、`tests/wechat/access-flow.test.mjs` 和 `tools/static-web/acceptance.mjs`。

## ADR-038 — 到访记录与可选本机收件端（2026-12-15）

- 保留 ADR-037 的独立静态部署。仅由回环地址上的预览服务器注入收件适配器，普通静态站和小程序保持离线导出。人工处理与本机展示仅用于试点。生产鉴权、外部地图 SDK、跨设备同步和公共发布另行审查。
- 一次到访可含多项事实。采用 petaccess-visit/2，记录编号、修订、分项和回执独立。默认只允许核查，照片不进入公开资料。独立存储收件凭据，不随备份或导出包传播。旧包缺授权时禁止提为候选。
- 试点收件库由独立 SQLite 迁移创建，分项结果与审核历史同一事务写入。公开视图仅投影有授权且经过采纳和发布两步的摘要。原规则、管理方声明、异议和普通观察各走原有核验流程。撤回即从后续读取中去除，离线副本不受远程控制。
- 普通犬规则不代替工作中或训练中的服务犬专项依据。两端共用分区用餐判断。真实餐厅名录只供查找和补充资料，不生成 Place、坐标、规则或现场结论。运行说明见 `docs/COMMUNITY.md`。

## ADR-039 — 街道地图走 Provider 适配器，高德优先（2026-12-19）

- 修订 ADR-008「Tencent first」：静态站先实现高德 JS API 2.0 适配器，腾讯仍可由同一接口接入。地图始终只是渲染层，聚类、选中、结论与事实不随底图改变。
- 新增 `apps/client-h5/src/static/map-provider.ts`（`MapProvider` 接口 + `AmapProvider` + `NullMapProvider`）。未配置 key 时使用 `NullMapProvider`：不发网络请求、不白屏，页面保留行政区列表。
- key 与安全密钥只能在构建期注入（`.env.*` 已忽略）；两者在前端必然可见，安全边界交给高德侧域名白名单与配额。真实值不入库。
- 坐标系边界收敛到一处：`coords.ts` 提供 WGS-84 ↔ GCJ-02 纯函数（含单测），数据集默认按 WGS-84 解释，仅在进入地图 Provider 时转换一次。
- 修订 ADR-037 的「无定位调用」：首页与地图页仅在用户主动点击时申请一次定位，坐标只存在于内存，不落盘、不上传、不进入任何导出。
- 虚构城市不接真实底图：`development_fixture` 继续使用示意画布，避免把虚构场所画到真实城市的街道上。
- 批量地理编码（地址→坐标）不在浏览器内调用，也不写入公开数据集；高德对地理编码结果的使用与存储另有条款约束，需单独审查。
- 参见 `apps/client-h5/src/static/coords.ts`、`map-provider.ts`、`geo.ts`、`tests/web-static/map-provider.test.mjs`。
