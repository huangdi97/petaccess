# R1 产品层回填报告（2026-12-07）

范围：本轮把静态通道（Web + 微信小程序）从"能跑"推进到"能公开讲清楚"。
不含：真实数据发布、上架、备案、法律审阅。

## 交付

| 主题 | 结果 | 证据 |
|---|---|---|
| 导航 | 底栏 4 项；≥1024px 左栏 264px + 内容 720px | 验收 `A:desktop navigation is a left sidebar` / `A:mobile navigation is the bottom bar` |
| 设计系统 | 字号 5 档、行高 2 档、8px 栅格、控件 8 / 卡片 12、断点 640/1024 | `A:type scale has at most five steps — 12/14/16/20/24` |
| 头图 | 16:9 hero，白字压在 72% 遮罩上 | `A:place title sits on the cover, once` / `A:hero scrim is a gradient under white text` |
| 密度 | 列表缩略图 96px、行距 18px、140ms 反馈 | `A:listing covers are card-sized` / `A:rows acknowledge a press in under 200ms` |
| 坐标 | 从产品面移除（数据字段保留、不渲染） | 代码审查：`SpatialSketch`/`SpatialOverview` 已删除 |
| 媒体 | cover / evidence 分离；许可、署名、条款、审核日志 | `A:photo credit and licence are published` 等 |
| 审核 | 决策日志（reviewer/时间/内容哈希/五项清单），构建器强制 | `tests/maintainer/review.test.mjs` 7 例 |
| 提交 | 场所级包（无坐标）+ 图片哈希 | `tests/local-first/contribution.test.mjs` 9 例 |
| 异议 | `open/upheld/withdrawn`，决定即发布 | `tests/maintainer/dispute-merge.test.mjs` 8 例 |
| 认领 | `sustained` 后发布管理方说明 | `A:a claimed venue speaks for itself, attributed` |
| 规则替换 | `supersedes_rule_id`，评估器不用被取代规则 | `A:a superseded rule shows the rule that replaced it` |
| 协议 | 草案 + 同意门禁 + 版本随包 | `A:terms page states it is a draft` / `A:submission asks for consent first` |
| 小程序 | 异议页、认领页、缩略图、异议提示 | `node tools/wechat/build.mjs` → 619.9 KB |

## 数字

- `test:static-local`：**162 pass / 0 fail**
- 浏览器验收：**65 checks / 0 failed**
- 数据构建：`files_verified: 19`
- ESLint 0；Prettier 全过；Engineering gate **PASS**
- 微信主包 619.9 KB（预算 1900）

## 未完成 / 外部

1. 协议草案需执业律师（`docs/TERMS.md` 第 4/7/10 条）；
2. 已发布观察无 TTL，只有 freshness 提示（`docs/RETENTION.md` §6）；
3. 删除请求无工单与编号；
4. 小程序真机与 DevTools 未验证（本机无环境）；
5. 真实公共数据 0 条，随包数据为显式标注的虚构夹具。
