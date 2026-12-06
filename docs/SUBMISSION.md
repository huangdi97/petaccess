# 提交（SUBMISSION）

用户在本机记下的现场记录，怎么变成公开事实？这条链路叫**提交**，不叫上传——
因为没有任何一步是自动发布的。

## 1. 精度：只到场所

一条现场记录只声明**哪个场所**（可选：哪个区域），不携带坐标。

| 字段 | 有 | 说明 |
|---|---|---|
| `place_id` | 必填 | 必须已收录；未收录场所的记录只能留在本机 |
| `zone_id` | 可选 | 场所内部划了区域时更具体，仍然不是坐标 |
| `observed_at` | 必填 | 观察时间（不是提交时间） |
| `fact_type` / `summary` | 必填 | 看到什么，一句话 |
| `lat` / `lng` / 轨迹 | **没有** | 提交包里不存在的字段，不是"不用" |

原因：坐标可以反推位置，而位置属于个人。场所级已经能回答"这里能不能带狗"，
不需要知道你在哪一扇门前。

## 2. 三类数据严格分开

| 层 | 内容 | 离开设备 |
|---|---|---|
| 本机原始记录 | id、场所、区域、时间、说明 | 只有你点"生成提交包"时 |
| 提交包 | `schema` + `contribution`（白名单字段）+ `delivery_status` | 你手动交给维护者 |
| 公开记录 | `RealityRecord`：带 `source_id`、`verified_at`、`freshness` | 审核通过后才进入数据包 |

提交包**不含**宠物档案、收藏、浏览历史、偏好设置——这是白名单，不是"记得删"。

## 3. 怎么提交

1. 客户端「记录」页 → 某条本机记录 → **生成提交包**（下载一个 JSON）；
2. 把文件交给维护者（邮件、issue、任何你信任的渠道）；
3. 维护者执行：

```bash
node --experimental-strip-types tools/maintainer/cli.mjs import-contributions --in <文件或目录>
node --experimental-strip-types tools/maintainer/cli.mjs validate-candidates --registry datasets/registry/contributions.json
```

4. 进入 `PENDING_REVIEW`，**此时还没有任何公开影响**；
5. 审核按 [REVIEW.md](./REVIEW.md) 走：五个问题 + 决策记录（reviewer、时间、内容哈希）；
6. 通过后由维护者写入数据集并重建数据包——你的记录这时才以公开事实出现，
   且带着"来源=贡献者观察"。

## 4. 提交包长什么样

```json
{
  "schema": "petaccess-contribution/1",
  "exported_at": "2026-12-07T09:01:00Z",
  "contribution": {
    "kind": "observation",
    "place_id": "11111111-1111-4111-8111-111111111111",
    "city_id": "demo",
    "zone_id": null,
    "fact_type": "observed_animal_present",
    "observed_at": "2026-12-07T09:00:00",
    "summary": "牵引犬沿步道行走",
    "source_type": "contributor_observation"
  },
  "delivery_status": "EXPORTED_BY_USER",
  "not_delivered": true
}
```

`not_delivered` 是刻意的：导出动作不产生送达，更不产生发布。

## 4.5 图片证据：单独通道

图片**不内嵌**在提交包里（base64 会让包变大，而且审核本来就要看原图）。

1. 「记录」页 → 某条记录 → **附带图片证据** → 选择图片；
2. 客户端计算每张图的 `sha256`、字节数、文件名，写进包：

```json
"attachments": [
  { "filename": "sign.jpg", "sha256": "9f2c…", "bytes": 231004, "caption": "门口告示牌" }
]
```

3. 你把 JSON **连同图片文件**一起交给维护者；
4. 维护者核对哈希一致，才开始看图审核——哈希不一致说明收到的不是被登记的那张。

包里永远只有元数据，没有像素。

## 5. 保留与删除

- 本机：你删了就是删了，没有副本；
- 提交包：在你手上，你自己保管；
- 候选池：拒绝或撤回时删除原始条目；
- 已发布：在 `DECISIONS.md` 记录一条撤回，重建数据包后从客户端消失。

## 6. 什么时候才需要服务器

当「即时可见」「多人审核」「限流防滥用」「逐条追溯谁改了什么」四条里出现两条以上。
在那之前，提交靠人工交付 + 人工决策，代价是延迟，收益是没有账号、没有位置数据、
没有长期运维面。
