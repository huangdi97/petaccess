# 审核与证据（REVIEW）

这份文档回答两个问题：**谁在什么时候审什么**，以及**什么样的东西算证据**。
凡是"已审核"三个字出现的地方，背后都必须有一条可查的决策记录；否则它只是自称。

## 1. 审核不是打勾，是一条记录

一条素材只有在满足下面全部条件时才会被发布：

1. 有人在 `datasets/fixtures/review-log.json` 里留了决策：`APPROVED`、审核人姓名、时间；
2. 该决策的 `content_sha256` 与**当前文件字节**一致（换图 = 换哈希 = 需要重新审）；
3. 决策里五个问题逐项答"是"（见下）；
4. 构建器 `tools/dataset-builder/build.mjs` 校验通过。

构建器会**用决策记录覆盖**媒体记录上的 `reviewer` / `reviewed_at`：
发布数据里的"由谁审核"永远来自日志，不是某人手写的字符串。

```bash
# 待审队列：每条都带对象、权利、署名、说明、哈希和五个问题
node --experimental-strip-types tools/maintainer/cli.mjs review-queue

# 记录决策（approve / note / hold / reject）
node --experimental-strip-types tools/maintainer/cli.mjs review-decide \
  --subject media:<media_id> --decision approve \
  --reviewer "张三" --at 2026-12-07T10:00:00 \
  --checks rights,target,caption,people,source_host \
  --note "店方授权邮件 2026-12-06"

pnpm data:build   # 无匹配审批则构建失败
```

决策是**追加**的：后来的决策按时间覆盖先前结论，历史不删除。撤销发布 = 再记一条 `REJECTED`。

## 2. 五个必答问题

| key | 问题 | 不通过即拒 |
|---|---|---|
| `rights` | 权利依据成立吗？ | 无授权、许可缺署名或条款链接 |
| `target` | 它证明的对象具体吗？ | 挂给"整个场所"而不是某条规则/某次观察 |
| `caption` | 说明只描述画面吗？ | 出现"很好/地道/值得来"这类评价 |
| `people` | 画面有可辨认的个人、门牌、车牌、儿童吗？ | 有且无同意 |
| `source_host` | 来自美团/点评/小红书/微博吗？ | 是（只链接，不转载） |

## 3. 什么算证据

| 类型 | 证据要求 | 现有字段 |
|---|---|---|
| 规则 | 来源必须是**能落到具体发布者**的文件或页面：管理方公告、法规条文、现场标识照片 | `rules.source_id` → `sources.url` |
| 现场观察 | 必须带采集时间、核验时间、来源；没有来源的观察不发布 | `reality.observed_at / verified_at / source_id` |
| 图片 | 必须挂在**某条规则或某次观察**上（`role: evidence` + `target_type/target_id`），带说明、权利、署名；视频还要有 `poster_url` | `media.*` |
| 头图 | 只能是 `role: cover`，只装饰，**永不作为证据**；一个场所最多一张 | `media.role = cover` |

三条边界是刻意的：

- **看不见的来源不算来源**：`sources.url = null` 时页面上明说"该来源没有公开链接"，而不是留白。
- **照片不能替规则说话**：图与规则/观察是绑定关系，不是摆在一起。
- **演示素材也走同一条流程**：现在的 7 张图都由 `development-fixture` 逐项答过五个问题，
  日志里写着它是演示数据、不是真实场所实拍。

## 4. 争议

用户报告"照片与事实不符"或"这不是这家店"时：

1. 记一条 `REJECTED`（`--note` 说明原因），素材立刻从下一版数据中消失；
2. 需要替换时走新素材 + 新审批，不复用旧哈希的审批；
3. 若争议涉及字段口径，改 `DECISIONS.md`，不改这篇流程。

## 5. 异议（dispute）

任何人（含场所管理方）都可以对**一条已发布记录**提出异议。异议不是评论：它是对具体记录的正式挑战。

- 提交：在场所页某条规则下「对这条提出异议」，选择理由（事实不符/已过时/不是这个场所/带有不当评价/权利问题）、写清依据、选择署名，生成一份 `petaccess-dispute/1` 包；包里带同意的协议版本；
- 状态：`open`（争议中）/ `upheld`（异议成立）/ `withdrawn`（撤回）；
- 展示：`open` 与 `upheld` 的异议**原文**显示在被挑战记录下方，标注提出人；我们不改写投诉内容；
- 决定：由维护者写入数据集（`disputes` 记录），与规则/观察一起通过校验；
- **异议 ≠ 下架**：它先产生"存在争议"状态，撤回、更正或加注由审核决定。

链路已闭合：`import-disputes` 把包放进候选池（PENDING_REVIEW），`decide-dispute` 记录决定，构建器在**有决定时才发布** —— upheld 带更正说明、withdrawn 保留可见、rejected 不发布；被挑战的记录若已不存在，异议随记录一起丢弃并记原因。认领（`import-claims`）同理，只是认领的"发布"仍需维护者把它写进管理方说明。
