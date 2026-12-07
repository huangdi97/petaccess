# R1_STATIC_DATA_REPORT — 公共数据包实测

## 1. 结论（先给结果）

| 项 | 实测 |
|---|---|
| 公共数据包是否可生成 | **是**（`pnpm data:build`） |
| 是否通过独立校验（重算 SHA-256） | **是**（`pnpm data:validate`，0 error / 1 warning） |
| 数据包中的真实公共数据 | **0 条**（未发布任何真实场所/规则） |
| 数据包中的开发夹具 | 1 城市 / 2 场所 / 6 条规则 / 1 条现场记录 / 4 个来源 |
| `publication_status` | `development_fixture`（客户端界面显式标注「虚构测试数据」） |
| 被门禁拦下的候选 | 8 条规则中 2 条：1 `HOLD`、1 `REJECTED` |

## 2. 数据包结构（实际生成）

```
datasets/public-data/
  manifest.json                schema_version=petaccess-public/1
                               dataset_version=2026.12.04
                               published_at=...
                               minimum_client_version=0.3.0
                               publication_status=development_fixture
                               supported_cities[1] / coverage_statistics / files[9] / redirects{} / tombstones[]
  build-report.json            构建期门禁账本（含被拒发条目）
  cities/index.json
  cities/demo/places.json      (2) 权益: 1 有坐标, 1 无坐标(location=null)
  cities/demo/zones.json       (4)
  cities/demo/rules.json       (6)
  cities/demo/reality.json     (1)
  cities/demo/facilities.json  (1)
  cities/demo/sources.json     (4)
  cities/demo/evidence.json    (4)
  cities/demo/search-index.json(2 entries)
```

每个文件在 manifest 中有 `bytes` + `sha256`；校验器对磁盘字节重算并比对，不一致即 error。

## 3. 发布门禁（构建器实现，fail-closed）

`tools/dataset-builder/build.mjs` 顺序：

1. **决定门禁**：规则的 `decision.final_decision` 必须是 `APPROVED` / `APPROVED_WITH_NOTE`；
   `HOLD` / `REJECTED` / 缺失 → 丢弃并记入 `build-report.json`。
   若 `publication_status=reviewed` 而 reviewer 为空 → 直接抛错（Agent 不得代签）。
2. **来源门禁**：规则无 `source_id` 或引用不存在的来源 → 校验失败，**不写任何文件**。
3. **白名单投影**：只输出约定字段（`projectPlace/projectRule/projectReality/...`）。
4. **写实门禁**：现实记录必须 `publishable=true` 且有来源，否则不进包（记账）。
5. **坐标门禁**：没有真实坐标就写 `null`；有坐标必须声明 `coordinate_source`。
6. **校验**：`assertValidBundle` 在写盘前跑完整校验（ID 唯一、引用完整性、枚举、
   日期、坐标范围、城市归属、私有字段递归拒绝、搜索索引覆盖全部场所）。
7. **完整性**：序列化后计算 SHA-256 与字节数写入 manifest。
8. **原子性**：先 `rmSync(outDir)` 再写，构建失败不会留下半个包（失败在校验阶段即中止，早于 rm）。

## 4. 篡改拒绝测试（`tests/static-data/dataset.test.mjs`，18 用例全 PASS）

被拒绝的反例（全部实测）：

| 篡改 | 结果 |
|---|---|
| 场所里塞入 `owner_email` | error：forbidden private field |
| 规则 `source_id=null` | error：rule must cite a source_id |
| 规则引用不存在的来源 | error：unknown source |
| 重复 `place_id` | error：duplicate place_id |
| 有坐标但 `coordinate_source=null` | error：coordinate_source is required |
| `lat=991.2` | error：lat out of range |
| 现实记录 `observed_at=null` | error：observed_at is required |
| 搜索索引缺场所 | error：place is not indexed（构建期） |

私有字段识别采用「分段匹配」：`owner_email` / `user_id` / `private_notes` 被拒，
`source_id` / `place_id` 这类公共标识不被误杀。

## 5. 真实数据现状（不粉饰）

- 历史 pilot：10 个真实上海场所、33 条 RuleCandidate、3 条 ObservationCandidate。
- 人工审核决定（`HUMAN_REVIEW_DECISIONS_R2_FINAL.json`，reviewer `huangdi97`，2026-09-16）：
  **APPROVED 23 / HOLD 9 / REJECTED 5**。
- 已进入静态公共包的：**0**。
  23 条获批候选仍存放在 DB / 候选台账（`docs/reality_audit/real_pilot_evidence.json` 等），
  转成静态公开发布还缺两件事：
  (a) 每条规则的完整来源清单与权利状态（部分条目历史记录为 `snippet ×N（需核验）`）；
  (b) 产品所有者对「静态公开发布」的明确授权。
  本轮**不代签、不代发布**，因此 `datasets/registry/` 为空，随包数据全部是
  `publication_status=development_fixture` 的**虚构**夹具。

真实数据进入首发的操作路径：

```bash
# 1) 维护者把审核通过的候选整理成 reviewed registry（结构见 docs/architecture §5）
# 2) 构建并校验
pnpm data:build -- --registry datasets/registry/shanghai-reviewed.json --publication-status reviewed
pnpm data:validate
# 3) 重编 Web / 小程序
pnpm build:web:static
node tools/wechat/build.mjs
```

## 6. 更新与回滚（本轮实现范围）

已实现：版本化 manifest、按城市分文件、完整性哈希、校验失败即拒绝装配、客户端显示
数据版本与覆盖、`/data` 页面如实说明「本构建不自动联网更新」。

未实现（不声称）：远程数据包下载、增量更新、原子切换与自动回滚、manifest 签名。
这些属于 `CONNECTED_*` / 后续版本；本轮只在文档与验收矩阵中标记 `NOT_RUN/DEFERRED`。

## 7. 哈希说明

`sha256` 只用于**内容完整性**（防止装配/传输损坏与 manifest 不一致）。
它**不证明发布者身份**：如果 manifest 与包内容一起被替换，客户端无法自证。
可信发布链（签名 manifest / 密钥轮换）是明确的后续工作项。
