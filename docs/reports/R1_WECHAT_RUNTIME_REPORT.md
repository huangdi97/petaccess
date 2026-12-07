# R1_WECHAT_RUNTIME_REPORT — 微信小程序运行实测

## 1. 技术选型（ADR-036）

原生微信小程序 + TypeScript，共享 `domain-core` / `static-data` / `storage-adapters`。
不使用 Taro（包体与首屏无法在本环境验证），不恢复旧 uni-app x，不使用 `web-view` 包装整站。

## 2. 构建实测

```
node tools/wechat/build.mjs
→ 39 文件 / 123.1 KB
   shared 75.3 KB (含 domain-core + static-data + storage-adapters + app core)
   pages  30.7 KB
   data   12.5 KB (bundled dataset, 生成 data/dataset.js)
   app.*   3.1 KB
   预算 1900 KB → 通过
```

产物：`apps/client-wechat/miniprogram/`（可被开发者工具直接导入；`project.config.json`
的 `miniprogramRoot` 指向它，`appid` 为 `touristappid` 占位）。

## 3. 页面与路由

`app.json` tabBar：搜索 / 场所 / 我的记录 / 我的（2026-12-07 由 发现 / 空间 / 记录 / 我的 改名，见 ADR-036 的 IA 一节）；另有 场所详情 / 数据 / 关于 等页面。
所有页面通过 `require("../../shared/core.js")` 调用同一份逻辑，页面本身不含判定逻辑。

| 页面 | 功能 |
|---|---|
| discovery | 城市选择、搜索、场所列表、覆盖说明、fixture 横幅 |
| spaces | 当前城市场所列表（L0，无地图） |
| place | 身份 / 判断 / 规则 / 现场 / 设施 / 来源证据 / 收藏 / 分享 |
| records | 本地观察（增删）+ 贡献草稿（保存/导出/删除） |
| pets | 本地宠物档案（新增/设为当前/删除） |
| mine | 查询语境切换、收藏、数据导出、清除本地数据 |
| data | 数据版本/覆盖/更新策略 |
| about | 方法说明与词义 |

## 4. 核心任务测试（无 DevTools）

`tests/wechat/core.test.mjs`：**14 tests / 14 pass**，使用 fake `wx` 存储 + 真实数据包：

- boot 后无 error、数据版本一致
- 发现页列出场所；按别名搜索命中目标场所
- 搜索不存在内容 → `no_match`（不是「没有限制」）
- 打开场所得到规则摘要；**未指定动物语境时不给个体结论**
- 有本地宠物时产出 `ClientAccessAnswer`（effect ∈ allowed/conditional/prohibited/unknown），
  答案可解释（explanation_items ≥ 5）
- 同一语境重复求值结果稳定
- 区域规则仅在选中该区域时进入 scope（`zone_requested` / `zone.id` 断言）
- 宠物档案在新仓库实例（同一 wx 存储）中仍存在
- 本地观察不出现在任何公共数据文件中
- 贡献导出：`delivery_status=EXPORTED_BY_USER`、`not_delivered=true`，不含宠物/偏好字段
- 未知场所 id → `not_in_dataset` 状态，不崩溃
- fixture 数据带显式横幅
- 编译产物 `shared/core.js` 中不含 `wx.request` / `wx.login` / `getUserProfile` / `https://` / `/api/v1`

## 5. 分享

`pages/place` 的 `onShareAppMessage` 仅返回：

```
title: "<场所名> · 动物准入与共处信息"
path:  "/pages/place/index?place_id=<id>&dataset_version=<version>"
```

不含宠物、偏好、观察、备注或收藏。接收方数据版本不同 / 场所已撤回时，
场所页显示「未包含在当前数据包中」并提供返回入口，不出现空白页。

## 6. 未验证（必须如实标注）

| 项 | 状态 | 原因 |
|---|---|---|
| 微信开发者工具编译/预览 | **NOT_VERIFIED** | 本机未安装 DevTools |
| 真机运行 | **BLOCKED_EXTERNAL** | 无 AppID、无设备授权 |
| 原生 `map` 组件 | **DEFERRED** | 本轮 L0 无地图；未启用 |
| 小程序备案/类目/隐私指引 | **BLOCKED_EXTERNAL** | 需主体资质 |
| 正式发布/审核 | **BLOCKED_HUMAN** | 需产品所有者提交 |

因此本轮**不声称**「小程序已上线」，只声称「工程可构建、核心逻辑经测试、可被开发者工具导入」。
