# R1_DATA_GOVERNANCE_REPORT — 数据治理与发布门禁

## 1. 事实基线

| 项 | 值 | 来源 |
|---|---|---|
| pilot 真实场所 | 10（上海） | `REAL_DATA_PILOT_STATE.md` |
| RuleCandidate | 33 | 同上 |
| ObservationCandidate | 3 | 同上 |
| 人工决定 | APPROVED 23 / HOLD 9 / REJECTED 5 | `HUMAN_REVIEW_DECISIONS_R2_FINAL.json`（reviewer huangdi97，2026-09-16） |
| 已发布到静态公共包 | **0** | `datasets/public-data/manifest.json` |

## 2. 门禁实现（可执行）

`tools/dataset-builder/build.mjs`：

1. 逐条读取 `decision.final_decision`；只接受 `APPROVED` / `APPROVED_WITH_NOTE`；
   `HOLD` / `REJECTED` / 缺失 → 丢弃并写入 `build-report.json`（实测本次丢弃 2 条）。
2. `publication_status=reviewed` 时，`reviewer` 为空直接抛错 —— **Agent 不得代签**。
3. 规则必须 `source_id` 存在且来源存在，否则校验失败、**不写盘**。
4. 现实记录必须 `publishable=true` 且有来源。
5. 白名单投影 + 私有字段递归拒绝 + 引用完整性 + 坐标范围 + 枚举 + ISO 日期。
6. 序列化后计算 sha256/bytes 写入 manifest；`data:validate` 独立重算比对。

## 3. 为什么真实数据仍未发布

两条缺口，都不是代码问题：

1. **来源完整性**：历史台账中部分条目为 `snippet ×N（需核验）`（如港汇恒隆、和平饭店、
   Manner 凯虹店、星巴克西岸梦中心），达到「可公开发布」标准需要补齐一手来源与权利状态。
2. **发布授权**：把 23 条获批候选转为**公开发布**是对外行为，需要产品所有者明确授权。
   本轮明确不代签、不代发布。

因此随包数据是 `publication_status=development_fixture` 的**虚构夹具**，客户端每个界面都标注。

## 4. 真实数据进入首发的操作路径

```bash
# 维护者：审核 → 导出 reviewed registry（结构见 docs/architecture §5）
pnpm data:build -- --registry datasets/registry/<city>-reviewed.json --publication-status reviewed
pnpm data:validate           # 0 error 才继续
pnpm build:web:static        # 重新装配 Web（哈希再校验）
node tools/wechat/build.mjs  # 重新打包小程序
```

## 4.1 维护者命令行闭环（MAINTAINER_LOCAL，无需 Postgres/FastAPI）

```bash
pnpm maintainer import-contributions --in <导出目录> --registry datasets/registry/contributions.json
pnpm maintainer validate-candidates --registry datasets/registry/contributions.json
pnpm maintainer review-registry --registry datasets/registry/contributions.json --decisions <决策文件.json>
pnpm maintainer publish-dry-run --registry datasets/registry/contributions.json
pnpm maintainer build-public-dataset --registry <reviewed.json> --out datasets/public-data --publication-status reviewed
pnpm maintainer validate-public-dataset --bundle datasets/public-data
pnpm maintainer generate-search-index --bundle datasets/public-data
```

代码级不变量（`tests/maintainer/cli.test.mjs`，9 用例全 PASS）：
- 用户导出的贡献一律落为 `PENDING_REVIEW`，**且结构上不存在 `decision` 字段**；导入不产生候选。
- `review-registry` 在 `reviewer` 为空时**退出码 1 且不修改 registry**（Agent 无法代签）。
- 只有具名 + 带 `reviewed_at` 的决定才把贡献提升为候选并写入 `decision`。
- `publish-dry-run` 只写 `artifacts/maintainer-dry-run/`，输出单份 JSON（含 builder 摘要、错误、警告），
  并显式声明「不对外、不提交为公共数据」。

## 5. 与既有治理的关系

- 现有 FastAPI/Admin/Postgres 审核体系**未被替换**；它仍是候选管理与争议处理的地方。
- `MAINTAINER_LOCAL` 由现有栈 + 新增命令行工具共同承担；本轮**未把 Admin UI 接入**
  `datasets/registry` 的导出流程（`G20 = PARTIAL`）。
- 历史发布阻塞（`BLOCKED_BY_PUBLIC_API_BASE` 等）继续适用于 Connected Mode 发布，
  不再阻塞静态渠道。

## 6. 未做

- 真实数据的静态发布（上文原因）。
- 远程数据包分发与撤回传播（tombstones 字段已在 manifest 预留，未实现分发）。
- 候选去重与冲突裁决的自动化（仍为人工流程）。

