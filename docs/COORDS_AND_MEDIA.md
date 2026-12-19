# 坐标与图片：三条合法路径和当前结果

本文记录「怎么把场所的坐标和照片补齐」，以及每一条路现在走到了哪里。

## 结论（2026-12-20）

| 路径 | 结果 | 说明 |
|---|---|---|
| **B. OpenStreetMap** | ✅ 7 / 16 命中 | 名字完全相同且在深圳才算命中；已写进数据集 |
| **C. 人工点图** | ✅ 工具就绪 | `tools/geo-pick/index.html`，等人工点剩下 9 个 |
| **A. 深圳政务数据开放平台** | ⏸️ 需要账号 | 门户可达（HTTP 200），数据接口需要开发者 appKey，未注册前取不到 |
| **图片（Wikimedia Commons）** | ✅ 22 张候选 | 只出候选清单，**不自动入库**，等人挑 |

补齐后深圳 17 个场所里 **8 个有坐标**（1 个来自原资料包 + 7 个来自 OSM），
剩 9 个缺坐标（多数是社区宠物角，OSM 里没有条目）。

## 流水线

```
tools/datasets/geocode-osm.mjs --city shenzhen --apply   # B：查 OSM，写坐标补丁
tools/geo-pick/index.html                                # C：人工点图，导出补丁
node tools/datasets/apply-coords.mjs --city shenzhen     # 补丁 → 候选登记表
pnpm data:build                                           # 登记表 → 公开数据集
pnpm data:validate                                        # 校验
```

关键点：**改的是 `datasets/fixtures/dev-registry.json`（登记表）**，
`datasets/public-data/` 每次 `pnpm data:build` 都会被重写，改产物等于白改。

`apply-coords.mjs --patch <path>` 可以吃任意补丁文件，所以：
- OSM 补丁：`datasets/registry/shenzhen-coords.json`
- 人工补丁：`datasets/registry/shenzhen-coords-manual.json`（点图工具导出）

## 每一条路径的边界

### B. OpenStreetMap / Nominatim

- 授权 **ODbL 1.0**：要署名（OpenStreetMap contributors），派生数据同样开放；
- Nominatim 使用政策：**每次请求间隔 ≥ 1 秒**、带可识别 UA —— 脚本已遵守；
- 命中条件很严：`display_name` 含「深圳」且 `name` 与场所名或别名**完全相同**；
- 来源 id 约定：`sz-src-osm-nominatim-<slug>`（一个城市里 source_id 必须唯一）。

### C. 人工点图

`tools/geo-pick/index.html`：本地打开 → 填高德 Key（存 localStorage，只在浏览器）→
选场所 → 地图上点 → 「导出补丁 JSON」→ 存成
`datasets/registry/shenzhen-coords-manual.json` → 跑 `apply-coords.mjs --patch`。

来源标记为 `sz-src-manual-pick`，`evidence_strength: editorial_judgement` ——
一个是非判断，写清楚是编辑判断，不冒充官方数据。

### A. 深圳政务数据开放平台

门户能打开，数据接口需要开发者账号换取 appKey。**当前状态：BLOCKED_EXTERNAL（缺账号）**。
拿到账号后：取「公园名录」「地铁站」「母婴室」等数据集 → 按名称匹配 → 同样是写补丁。

### 图片：Wikimedia Commons

`tools/datasets/fetch-commons-media.mjs`：按场所名搜索，只保留
CC0 / 公有领域 / CC BY / CC BY-SA 的图片，输出：

- `datasets/registry/shenzhen-media-candidates.json`（机器可读）
- `docs/reports/SHENZHEN_MEDIA_CANDIDATES.md`（带缩略图、作者、授权）

**为什么不自动入库**：`media` 记录要求 `rights / license / attribution / reviewer / reviewed_at`，
自动填一个没人看过的图等于伪造审核；选哪张是判断，不是程序的决定。
人工挑好后，按 `PlaceMediaRecord` 写进对应候选的 `media`，再 `pnpm data:build`。

## 分类占位图（没照片时显示什么）

没有实拍头图/照片的场所，卡片与头图使用**分类占位图**，并固定带「示意图」角标。

- 放图位置：`apps/client-h5/public-static/media/placeholders/`
- 文件名：`<类别>.jpg`（也支持 jpeg / png / webp / svg），例如 `park.jpg`、`restaurant.jpg`、`mall.jpg`、`transit.jpg`
- 已有别名：`cafe/coffee/dining → restaurant`，`metro/bus/station → transit`
- 构建时自动扫描该目录，生成 `apps/client-h5/src/static/placeholders.generated.ts`（类别 → 文件），运行时零请求、零 404
- 查找顺序：该类别 → 退回 `park` → 都没有则显示图标块。**任何情况下都不会出现裂图**
- 用到它的地方：首页/搜索卡片（`ListingPhoto`）、场所页头图（`PlaceCover`）、搜索行、地图卡片与底部弹层（都经 `ListingPhoto`）
- 仓库自带的 `park.svg / restaurant.svg / mall.svg / transit.svg` 只是占位底图，删掉换成自己的照片即可，不用改代码

换图只需重新 `pnpm build:web:static`。

## 验证

```
pnpm test:static-local   228 pass / 0 fail
node tools/datasets/geocode-osm.mjs --city shenzhen   → matched 7 / unmatched 9
fetch-commons-media.mjs --city shenzhen              → 22 candidates / 17 places
```
