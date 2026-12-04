# R1_LOCAL_STORAGE_REPORT — 本地个人数据

## 1. 结构

```
StorageAdapter { get, set, remove, keys }
  ├─ MemoryStorage      (测试 / 环境不支持时, 带明确 warning)
  ├─ IndexedDbStorage   (Web)
  └─ WechatStorage      (小程序 wx.*Storage)
LocalPersonalRepository  (schema_version=1, 命名空间 pa:v1:*)
```

键：`pa:v1:{meta,pets,preferences,favorites,history,observations,drafts,settings}`。

## 2. 行为（全部有测试）

| 行为 | 测试 |
|---|---|
| 跨刷新/跨实例持久化 | `pets persist across repository instances`, `pet profile survives a reload`（浏览器） |
| 首次迁移写入默认值并报告版本 | `first migration writes defaults` |
| 未来版本号拒绝重写（不破坏用户数据） | `a future schema version is refused` |
| 损坏记录降级、不拖垮全局 | `a corrupted record degrades that record` |
| 非法记录在迁移时被丢弃并计数 | `invalid records are dropped during migration` |
| 配额不足 → `StorageQuotaError` | `quota failure surfaces as StorageQuotaError` |
| 导出含个人数据、无凭据 | `export contains the user's data and no credentials` |
| 导入：schema 校验 + 2MB 上限 + 回滚 | `import rejects unknown schema…` |
| 清除后个人键清空 | `clearing personal data removes every personal key` |
| 收藏切换与重载 | `favorites toggle and survive a reload` |
| 历史只保留最近 30 条 | `history keeps only the most recent 30 places` |
| 贡献导出白名单、未送达标记 | `a contribution export is whitelisted…` |
| 私人观察不出现在公共数据 | `personal observations never appear in a public dataset file` |

结果：**16/16 PASS**（`tests/local-first/storage.test.mjs`）。

## 3. 提示与边界

- 界面明确写：个人数据仅在本设备；清除浏览器/微信缓存会丢失且无法恢复；导出需用户主动执行。
- 不把本地存储描述成云备份，不承诺跨设备同步。
- 导入先备份、失败回滚（实现见 `importAll`）。
- 环境不支持 IndexedDB 时退回内存存储**并显示 warning**，不静默假装已持久化。

## 4. 未实现

- 存储加密（依赖平台能力，未评估）。
- 容量预检与自动清理策略（只有配额异常提示）。
- Service Worker 与 IndexedDB 的联合清理入口（`/privacy` 提供个人数据清除；
  缓存清除依赖浏览器/小程序容器）。
