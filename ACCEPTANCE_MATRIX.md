# ACCEPTANCE_MATRIX.md

| Gate | Acceptance | Status |
|---|---|---|
| G00 Repo | documented setup works | PASS |
| G01 Infra | PostGIS/Redis/MinIO health green | PASS |
| G02 Migration | upgrade + downgrade | PASS |
| G03 Rule Engine | unit matrix passes | PASS |
| G04 API | OpenAPI + integration | PASS |
| G05 Contract | generated TS client matches | PASS |
| G06 Admin | real CRUD/moderation/dispute | PASS |
| G07 Client H5 | pet→search→place→evaluate | PASS |
| G08 Map Mock | viewport/search/zone | PASS |
| G09 Pet AI Mock | suggestion + confirm | PASS |
| G10 Contribution | quick confirm + moderation | PASS |
| G11 Operator | claim→verify→questionnaire→rule | PASS |
| G12 Jurisdiction | regulation flow | PASS |
| G13 Dispute | E2E dispute | PASS |
| G14 Watch | rule change notification mock | PASS |
| G15 Privacy | no default continuous location history | PASS |
| G16 Security | secrets/RBAC/rate/upload | PASS |
| G17 E2E | Playwright core journey | PASS |
| G18 WeChat | build or precise external blocker | BLOCKED_EXTERNAL (B-01/B-02) |
| G19 Android | build or precise external blocker | BLOCKED_EXTERNAL (B-01/B-03) |
| G20 iOS | build or precise external blocker | BLOCKED_EXTERNAL (B-01/B-03) |
| G21 HarmonyOS | build or precise external blocker | BLOCKED_EXTERNAL (B-01/B-03) |
| G22 Docs | setup/architecture/release | PASS |
| G23 Final Audit | evidence-backed final report | PASS |

Statuses:
- NOT_RUN
- PASS
- PARTIAL
- BLOCKED_EXTERNAL
- FAIL

Never mark PASS without executing validation.

## 证据索引

- G00: README 快速开始 + scripts/*.sh 实际执行记录
- G01: `docker compose ps` 全 healthy；healthcheck 输出（PostGIS 3.5 / Redis PONG / MinIO live）
- G02: alembic upgrade→19 表；downgrade base→2 表；再 upgrade 成功
- G03: pytest services/api/tests 15 passed（GOAL #7 十条矩阵全含）
- G04: OpenAPI 50 paths；tests/integration 13 passed（真实 PostGIS+Redis）
- G05: openapi-typescript 生成 schema.d.ts；tsc strict PASS；客户端 50 路径可调用
- G06: Admin 流程经 API 实测（登录/质量/认领/异议/审计/用户）；vue-tsc + pnpm build 通过
- G07: 浏览器手工 E2E + Playwright 5/5（注册→豆豆→答案→快速核验）
- G08: Mock 地图渲染 + nearby(ST_DWithin)/trgm 检索 + zone GeoJSON 真查
- G09: /ai/pet-vision Mock 确定性建议 + requires_user_confirmation=true
- G10: 观察/核验创建 + 幂等重放 + 限流 429（集成测试）
- G11: tests/integration::test_operator_claim_full_loop（认领→批准→问卷→版本化规则→观察保留）
- G12: tests/integration::test_regulation_review_flow + 四态 review_status 演示数据
- G13: tests/integration::test_dispute_lifecycle（提交→反声明→办结→审计）
- G14: Celery worker 真跑 notify_rule_changes；通知落 Redis；二次运行 0（幂等）
- G15: 无连续轨迹字段；仅 bucket 存取（model+seed+API）；mine 页隐私说明
- G16: .env 未入库；密钥模式扫描 0；pip-audit / pnpm audit 无已知漏洞；RBAC 401/403 测试
- G17: playwright test 5 passed
- G22: README / docs/ARCHITECTURE.md / docs/PLATFORMS.md / BLOCKERS.md / 本矩阵
- G23: FINAL_RELEASE_REPORT.md

---

# R1 — Static-Local 渠道（v0.3-R1, 2026-12-04）

| Gate | 状态 | 说明 |
|---|---|---|
| G00 仓库接管 | PASS | 真实远端 master `58826da`，本地用独立 worktree 隔离用户未提交改动 |
| G01 ADR | PASS | ADR-032…036，历史 ADR 未改 |
| G02 Profile 分离 | PASS | 独立入口与构建；源码+产物扫描 |
| G03 Repository | PASS | static-data + storage-adapters |
| G04/G05/G06 数据 | PASS | 契约/构建器/校验器（fail-closed，SHA-256） |
| G07 规则一致性 | PASS | 49 Python 用例 → TS 逐字段一致（51/51） |
| G08 本地存储 | PASS | 16 用例 |
| G09 搜索 | PASS | 18 用例 |
| G10–G19 用户体验 | PASS | 浏览器 13 项检查；小程序 14 项核心测试 |
| G20 维护者工作台 | PASS（命令行路径） | `tools/maintainer/cli.mjs` 七个命令 + 9 用例；Admin UI 接入记为 TD-031 |
| G21 人工发布治理 | PASS（门禁）/ BLOCKED_HUMAN（真实数据） | 无来源/未批准不进包 |
| G22–G25 Web | PASS | 构建/无 API/移动端/PWA 离线刷新 |
| G26–G30 小程序 | PASS（构建与核心逻辑）/ NOT_VERIFIED（渲染与真机） | 123.1 KB |
| G31 小程序地图 | DEFERRED | L0 无地图 |
| G32 真机 | BLOCKED_EXTERNAL | 无 AppID/DevTools |
| G33 部署产物 | PASS（本地） | `artifacts/static-local-r1/` |
| G34 安全隐私 | PASS（本地范围） | 详见专项报告 |
| G35 Connected 回归 | PASS | 原构建命令通过，源码未改 |
| G36 Agent 视觉 | PASS | 8 张截图 |
| CI | PASS | `Static Local CI`（新增）+ `PR CI` 全绿：engineering gate / frontend build / backend tests / playwright subset |
| G37 真人视觉 | PENDING_REVIEW | 见 human-review |
| G38/G39 平台与上线 | BLOCKED_EXTERNAL / BLOCKED_HUMAN | 主体、备案、授权 |

完整证据见 `docs/reports/R1_ACCEPTANCE_MATRIX.md` 与 `artifacts/static-local-r1/`。


