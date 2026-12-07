# R1_DOMAIN_PARITY — Python 引擎 ↔ TypeScript 求值器一致性

## 1. 对象与范围

| 项 | 值 |
|---|---|
| 参考实现 | `services/api/app/rulespec/evaluator.py`（未修改） |
| 移植实现 | `packages/domain-core/src/evaluator.ts` |
| 一致性用例 | `tests/domain-parity/fixtures/evaluator-cases.json`（49 条） |
| 期望值来源 | 真实 Python 引擎录制：`tests/domain-parity/record_python_expected.py` → `expected/evaluator-expected.json` |
| 执行器 | `node --experimental-strip-types --test tests/domain-parity/evaluator-parity.test.mjs` |
| 本会话结果 | **51 tests / 51 pass / 0 fail**（49 用例 + 2 结构性断言） |

## 2. 语义矩阵（每条用例都在 fixtures 中可查）

| 类别 | 用例 | Python 判定 | TS 判定 |
|---|---|---|---|
| 无规则 | `no_rules_unknown` | UNKNOWN | 一致 |
| 空间不匹配 | `rule_other_place_out_of_scope` / `bare_rule_without_spatial_owner_out_of_scope` / `zone_rule_ignored_when_no_zone_requested` | UNKNOWN | 一致 |
| 允许 | `explicitly_allowed_match` | MATCH | 一致 |
| 禁止 | `explicit_prohibition_restricted` | RESTRICTED | 一致 |
| 条件未满足 | `conditional_obligation_unmet` | CONDITIONAL | 一致 |
| 条件已满足 | `conditional_obligation_flag_false_satisfied` / `conditional_rule_without_conditions_match` | MATCH | 一致 |
| 阈值缺输入 | `max_weight_missing_input_unknown` / `min_weight_missing_input_unknown` / `shoulder_height_missing_input_unknown` / `max_count_missing_input_unknown` | UNKNOWN（`missing_query_input`） | 一致 |
| 阈值满足 | `max_weight_within_limit_match` / `shoulder_height_within_limit_match` | MATCH | 一致 |
| 阈值超出 | `max_weight_exceeded_conditional` | CONDITIONAL（失败检查=未满足条件，不是禁止） | 一致 |
| 条件畸形 | `malformed_threshold_no_numeric_does_not_block` | MATCH（不臆造判定） | 一致 |
| 时间窗口 | `time_window_inside_match` / `time_window_outside_conditional` / `time_window_wrong_weekday_conditional` / `time_window_overnight_wraparound_match` | MATCH / CONDITIONAL | 一致 |
| 日期窗口 | `date_window_inside_match` | MATCH | 一致 |
| Zone 覆盖 Place | `zone_rule_shadows_place_rule` | RESTRICTED（zone 赢） | 一致 |
| Zone 查询无 zone 规则 | `zone_query_without_zone_rule_uses_place_rule` | MATCH | 一致 |
| 冲突 | `conflict_allowed_vs_prohibited` | CONFLICT | 一致 |
| 非治理状态 | `superseded_rule_excluded` / `withdrawn_rule_excluded` / `archived_rule_excluded` | UNKNOWN | 一致 |
| 其他状态仍治理 | `pending_review_status_still_governs` / `disputed_status_still_governs` | RESTRICTED | 一致（同时记录为边界，见 §4） |
| 生效期 | `effective_from_future_out_of_scope` / `effective_to_past_out_of_scope` / `effective_window_in_scope` | UNKNOWN / RESTRICTED | 一致 |
| 服务犬分离 | `ordinary_pet_rule_does_not_govern_service_dog` / `service_dog_rule_governs_working_dog` / `service_dog_rule_does_not_govern_ordinary_dog` / `service_dog_rule_governs_unknown_role` / `ordinary_pet_rule_governs_plain_dog` | 各自一致 | 一致 |
| 其他动物类别 | `cat_rule_does_not_govern_dog` / `other_scope_governs_any_species` | UNKNOWN / RESTRICTED | 一致 |
| 行动不匹配 | `action_mismatch_out_of_scope` | UNKNOWN | 一致 |
| 例外 | `exception_with_source_exempts_prohibition` / `exception_without_source_never_applies` / `exception_withdrawn_status_ignored` / `exception_expired_ignored` / `conflicting_exceptions_keep_base_rule` | MATCH / RESTRICTED | 一致 |
| 未知+未满足并存 | `unknown_input_with_unmet_condition_is_unknown` | UNKNOWN（UNKNOWN 优先） | 一致 |
| 来源引用 | `multiple_rules_same_effect_sorted_source_refs` / `rule_without_source_reports_empty_source_refs` | 排序后的 source_refs | 一致 |

## 3. 时间语义（移植时唯一需要显式定义的地方）

Python 用 naive `datetime` 比较；浏览器没有「无时区时间」类型。移植把时间统一为
**墙钟（wall-clock）**：

- 所有时间戳是 ISO-8601 字符串，**偏移量被忽略**；
- 比较用 `YYYYMMDDHHMMSS` 数值键（`packages/domain-core/src/time.ts`），
  与 naive datetime 比较等价；
- `time_windows` 的 `days` 用 0=周一…6=周日（对齐 Python `weekday()`），跨夜窗口按分钟比较。

理由：一条「22:00–02:00 禁止」的规则说的是**场所当地时间**；若按 UTC 瞬间比较，
不同时区的浏览器会给出不同结论。把时区从信任边界里拿掉，而不是藏起来。

## 4. 已知范围差异（诚实声明）

1. **未移植 `v05_resolver.py`**（679 行，依赖 DB 规则层级 / `EffectiveRuleSet` /
   statutory proviso / guide-dog safety / source-scope semantics）。
   本地结论在「多层级法律+管理方规则叠加」场景下只可能更保守（更多 UNKNOWN），不会更宽松。
   Connected Mode 继续使用它。
2. **`pending_review` / `disputed` 仍参与治理**：这是 Python 引擎既有行为，两者一致。
   发布门禁在数据构建器里（未审核/未批准候选不进包），不在求值器里。若未来要让
   `pending_review` 不参与，必须同时改 Python 与 TS 并重录 fixtures —— 不允许单边改。
3. **未知 `animal_scope` 的例外**：Python 会抛 `ValueError`；TS 选择跳过该例外
   （=基础规则继续治理），且数据集校验器在构建期就拒绝非法 scope。
   分歧只存在于「本应被构建器拦掉」的脏数据路径，已记录。
4. 求值器不读时钟：`date_time` 必须由调用方传入。客户端传 `nowIso()`，测试传固定值。

## 5. 复现命令

```bash
# 重新录制（需要 Python 环境）
uv sync --dev --all-packages
uv run python tests/domain-parity/record_python_expected.py

# 一致性门禁（不需要 Python）
node --experimental-strip-types --test tests/domain-parity/evaluator-parity.test.mjs
```

CI（`.github/workflows/static-web-ci.yml`）同时跑两者：
Windows job 重新录制后 `git diff --exit-code tests/domain-parity/expected`，
即「录制结果若发生变化，构建失败」。这样就不会出现「悄悄重录把分歧写成正确」。
