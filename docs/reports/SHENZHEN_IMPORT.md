# 深圳（shenzhen）静态数据集导入报告

- 生成器：`tools/datasets/import-shenzhen.mjs`（唯一输入：`深圳宠物空间规定与事实素材包.md`，检索截止 2026-12-09）
- 产物：`datasets/public-data/cities/shenzhen/*.json` + `manifest.json` / `cities/index.json` 条目
- 中间产物（入库、可复核）：`datasets/fixtures/dev-registry.json`（新增 17 个 `city_id=shenzhen` 候选）、`datasets/registry/shenzhen-source-register.json`（素材包 S1..S30 全表镜像）
- 发布状态：`development_fixture`

## 1. 为什么导入落点是 registry

`pnpm data:build` 的行为是 **重建** `datasets/public-data`（`tools/dataset-builder/build.mjs` 第 311 行 `rmSync(outDir)`），
任何直接写进 `datasets/public-data` 的城市都会在下一次构建被删除。因此生成器写入构建器真正读取的输入
（候选 registry），然后**调用同一个 fail-closed 构建器**产出城市文件、manifest 与 cities-index，再自检产物。
发布校验仍然只有一道：`packages/static-data/src/validate.ts`（未改动、未放宽）。

## 2. 计数（shenzhen）

| 项目 | 数量 |
| --- | --- |
| places | 17 |
| zones | 21 |
| rules | 23（prohibited 6 / allowed 14 / conditional 3） |
| reality（observations） | 9（其中 4 条带 `contradicts_rule_id`） |
| facilities | 37 |
| evidence | 28 |
| sources（发布记录） | 28 条引用记录，覆盖素材包 18 个来源编号 |
| media | 0 |
| disputes | 0 |
| operator-statements | 0 |

全套（demo + shenzhen）构建输出：cities 2、places 22、rules 35、reality 11、sources 42、有坐标 5 / 无坐标 17；
校验 `errors: 0`，仅 1 条 `DEVELOPMENT FIXTURE` 警告（既有行为）。

`animal_scope` 分布：`dog` 6、`ordinary_pet` 14、`service_dog` 3 —— 素材包里「条例只写犬只 / 现场标识写宠物」的差异被保留为
两条不同 scope 的规则（例：深圳湾公园 `dog` 禁入来自《深圳市养犬管理条例》第 24 条，`ordinary_pet` 禁入来自园方对媒体的口径）。

## 3. 规定 vs 事实（关键要求）

- **深圳湾公园**：`prohibited` 规则 2 条（`dog` ← S6 第 24 条；`ordinary_pet` ← S10 园方口径）+ `service_dog` `allowed` 1 条（S6 例外）；
  观测 3 条（直饮水舔饮事件 S10 / 自媒体「遛狗胜地」攻略 S22 / 园方声明 S10），与规则是**不同记录**，事件与攻略均以
  `contradicts_rule_id` 指向禁入规则 —— 官方规定与 UGC 攻略的冲突在数据里是可见的，而不是合并成一句结论。
- **大雁山森林公园**：place 级 `prohibited`（本体，S15）+ zone 级 `allowed`（`宠物游乐场` zone，S15/S18），
  分区建模；另有 2 条观测（区级答复、口径差异「犬、猫、家禽及观赏鸟类」S15）。
- **虹桥公园**：素材包只记录了直饮水点被围挡（S10），**没有宠物规则**，因此该 place 无规则 → 评测结果只能是 UNKNOWN，
  不会被写成「可以」或「禁止」。
- **无坐标**：仅景田北六街有坐标（素材包原文 `(22.558213, 114.035704)`，S30），其余 16 个 place 发布 `location: null`。

## 4. 溯源机制

1. 每个 place / zone / facility / rule / observation 都带 `anchor`，是素材包的**逐字片段**；生成器在包文本中查找，
   找不到就中止（本次校验 107 条 anchor 通过）。
2. 每个 `source_id` 都必须对应素材包 §九 来源表的 S1..S30 行，且 URL 与该行逐字符一致（本次 30 行全部核对通过）；
   缺引用 = 硬失败，不是警告。
3. 引用关系（rule→source、reality→rule、evidence→rule/observation、facility→zone）在写盘前先做完整性检查。
4. `evidence.excerpt` 是素材包原文（不是原始网页原文），已在 `sources.issuer_verification = not_verified_by_this_import` 标注：
   本导入**没有**回访原始网页。

## 5. 未能导入的断言与原因

| 素材包内容 | 处理 | 原因 |
| --- | --- | --- |
| 「深圳地铁、常规公交暂不能带宠物」 | 未导入 | 素材包以未被标注来源的补充事实形式写出，S1..S30 中没有对应条目，无 `source_id` 可引 |
| 罚则（警告 + 500 元罚款、可暂扣犬只，S8） | 作为 rule 的 evidence 引文导入 | 数据模型无 penalty 字段，也没有对应的 `action` 取值，不能自造规则 |
| 《公园条例》第 42/43 条（出入口公告/示意图）、第 44 条（功能区要件）、第 49 条（智慧导览） | 未导入 | 属于管理方义务，没有可映射的 `action`/`animal_scope` |
| 禁养烈性犬 25 种（S26） | 未导入 | 素材包没有给出名单内容；模型无法表达「禁养品种」这一 subject |
| 「44 处 / 12 家 / 11 座」等宠物空间总数 | 未导入 | 素材包本身声明为民间整理、口径不一致、不可当权威全量；写进数据等于制造一个伪总量 |
| 景田北六街「围栏内可放开狗绳」（案例 E / §2.4，S30 与自媒体） | 未导入为观测 | 素材包未给该条观察的日期，`reality.observed_at` 必填且不允许无日期观测；冲突仅在本报告说明 |
| 深圳湾吸烟投诉答复（S28，仅到年份）、宠物补水站报道（S29，无日期）、龙岗区口径（S14，无日期）、遛狗不牵绳罚 500 元（S25，仅年份） | 未导入为观测 | 同上：无可靠日期，不能捏造 `observed_at` |
| 媒体照片 / 截图 | 未导入（`media.json` 为空） | 没有授权证明；数据的规则是「无 rights grant 就不发布图片」 |
| operator statement / dispute | 为空 | 需要具名提出方/裁决记录，素材包里没有，不能代填 |

素材包 S1..S30 中**未发布**的编号（12 个）：S3、S5、S7、S9、S14、S21、S23、S24、S25、S26、S28、S29。原因分别是：
与已导入来源重复（S3/S5/S7/S9/S21/S23/S24）、无日期（S14/S25/S28/S29）、无法建模（S26）。
逐条状态见 `datasets/registry/shenzhen-source-register.json` 的 `imported` / `usage` 字段。

## 6. 需要人工复核的来源（B / C 级）

按素材包 §七 的分级（A = 人大/政府/城管/公园管理中心/深i公园；B = 主流媒体；C = 本地宝/自媒体/POI）：

| 编号 | 级别 | 用途 | 复核要点 |
| --- | --- | --- | --- |
| S10 | B | 深圳湾直饮水事件、园方口径、虹桥公园围挡 | 新闻转述园方口径，未见原文游园守则 |
| S18 | B | 大雁山宠物游乐场、莲花北、灵芝、龙岗河、罗芳郊野径的 `allowed` | 深圳日报「选列」名单，非全量，非管理方声明 |
| S19 | B | 泥岗东路口袋公园设施与 `allowed` | 政府公众号推文；「人宠共融」是报道用语，不是书面规则 |
| S20 | C | 四海/云曦/洪湖东/南油的 `allowed` 与开放时间 06:00–22:00 | 本地宝民间整理，需回访现场公示 |
| S22 | C | 深圳湾 UGC 攻略冲突 | 自媒体地图，作为「信息冲突」样本保留，不作规则 |
| S27 | B | H239 宠物友好巴士 `conditional` | 报道覆盖 H239；「仅周末节假日/需预约/查验证件」来自素材包补充说明与提醒表，未见条款原文 |
| S30 | C | 景田北六街坐标 | 腾讯地图 POI，素材包未给 URL（`url: null`），坐标仅此一处使用 |

A 级但仍是「答复」而非条文的有：S1（市城管局问答）、S11（深圳论坛帖内的市公园管理中心答复）、S12/S13/S15（区政府答复）、
S16/S17（公园管理中心/区政府页面）。

## 7. 数据建模中的判断（可争议，已在数据内标注）

1. **名单类 `allowed`**：宠物角/宠物乐园没有管理方书面规则，素材包只有命名 + 设施事实。这些规则以
   `rule_layer: "GUIDANCE"` + `normative_effect: "implied_by_named_pet_facility"` 发布，并在 `source_scope_exact`
   写明「民间整理名单/媒体选列，非官方名单文件」。明确有官方依据的 `allowed` 只有景田北六街（S17）。
2. **同一来源被多个场所以引用**：registry 校验按 candidate 解析来源，而 bundle 校验禁止同城 `source_id` 重复。
   为同时满足两道闸门，被多处引用的来源按场所生成引用 id（如 `sz-src-s18-lingzhi-park-pet-zone`），URL/标题/日期完全相同。
   代价是 `sources.json` 中同一来源出现多次（28 条记录 / 18 个来源编号）。
3. **月份精度**：S22 素材包只给 2026-08，观测 `observed_at` 记为 `2026-08-01`，并在 `summary` 中写明「按月初记录」。
4. **规则决策字段**：为了让规则通过 `build.mjs` 的发布闸门，每条规则带 `decision = {APPROVED, reviewer: "development-fixture", reviewed_at: 2026-12-09}`，
   并在 `decision.note` 写明「无人工复核，仅以 development_fixture 发布」。**没有任何人工审核发生过**，
   因此整包 `publication_status` 只能是 `development_fixture`（schema 只有 `reviewed` / `development_fixture` 两值，且 client 会在
   「数据与更新」页显示 development fixture 警示）。要升到 `reviewed` 需要一次真实人工复核 + 具名 reviewer。
5. **飞地规则冲突**：大雁山在 place 级同时存在 `prohibited`（本体）与 zone 级 `allowed`（宠物游乐场）。
   查询带 zone 时由 `resolveSpecificity` 的 Zone 覆盖 Place 语义给出 allowed；查询不带 zone 时评测器会返回 CONFLICT，
   这正是「本体禁入 / 宠物区例外」的真实结构，而不是数据错误。

## 8. 校验命令与结果

```
pnpm data:build        # ok: cities 2, places 22, rules 35, reality 11, sources 42; validation errors 0, warnings 1 (DEVELOPMENT FIXTURE)
pnpm test:static-local # tests 191, pass 191, fail 0
pnpm build:web:static  # ok: dataset 2026.12.09, development_fixture, files_verified 30
node --experimental-strip-types --test tests/static-data/shenzhen.test.mjs  # tests 14, pass 14, fail 0
node tools/datasets/import-shenzhen.mjs   # 幂等：连续两次运行 dev-registry.json / source-register.json 字节一致
```

## 9. 本次改动之外仍需处理（不在本任务写入范围）

1. `package.json` 的 `test:static-local` 是显式文件清单，未包含 `tests/static-data/shenzhen.test.mjs`；
   需要加一条才能让该文件进入常规闸门。原因是本任务的写入范围限定在 `datasets/`、`tools/datasets/`、`tests/static-data/`、`docs/`。
   （深圳数据本身已在该闸门内被覆盖：`dataset.test.mjs` 的「shipped bundle validates」会遍历所有已声明城市。）
2. `tools/dataset-builder/build.mjs` 的 `newCity()` 对非 demo 城市直接用 slug 作 `display_name`，所以
   `manifest.supported_cities[*].display_name` 与 `cities/index.json` 里深圳显示为 `"shenzhen"`。
   修法是在该处给 shenzhen 一个 `深圳` 标签（2 行改动），属于 `tools/dataset-builder/`（不在范围内）。
3. 若要发布到 `reviewed`：需要人工复核 23 条规则（尤其第 6 节的 B/C 级来源），把 registry 的 `publication_status` 与
   每条规则的 `decision.reviewer` 换成真实复核人与日期。
