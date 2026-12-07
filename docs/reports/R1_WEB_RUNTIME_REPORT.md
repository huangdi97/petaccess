# R1_WEB_RUNTIME_REPORT — 静态 Web 运行实测

## 1. 结论

| 项 | 实测 |
|---|---|
| `pnpm build:web:static` | **成功**（vue-tsc 0 error；vite 产物；装配 9 个数据文件哈希校验通过） |
| 静态产物 | `apps/client-h5/dist-static/`（入口 `static.html`，assets 分块） |
| 无后端运行 | **成功**：`tools/static-web/serve.mjs` 对 `/api*` 一律返回 404 |
| 浏览器验收 | **13 项检查 13 PASS / 0 FAIL，跨域请求 0** |
| 离线刷新 | **PASS**（Service Worker + `precache.json` 16 条） |

## 2. 路由追踪矩阵（静态渠道，ADR-036）

| 路径 | 名称 | 视图 | 需要登录 | 需要网络 | 数据来源 |
|---|---|---|---|---|---|
| `/` | discovery | StaticDiscoveryView | 否 | 否 | 本地数据包 |
| `/spaces` | spaces | StaticSpacesView | 否 | 否 | 本地数据包 |
| `/place/:id` | place | StaticPlaceView | 否 | 否 | 本地数据包 + domain-core 求值 |
| `/records` | records | StaticRecordsView | 否 | 否 | 本地存储 |
| `/pets` | pets | StaticPetsView | 否 | 否 | 本地存储 |
| `/mine` | mine | StaticMineView | 否 | 否 | 本地存储 |
| `/data` | data | StaticDataView | 否 | 否 | manifest |
| `/privacy` | privacy | StaticPrivacyView | 否 | 否 | 本地存储 |
| `/about` | about | StaticAboutView | 否 | 否 | 静态文案 |

Connected 渠道的既有路由（`/map`、`/contribute`、`/notifications`、`/boundary`、
`/place/:id/why`、`/operator-claim` 等）**未改动**，继续由 `src/router.ts` 提供。

## 3. 无后端证明（分两层）

1. **源码层**：`tests/web-static/no-backend.test.mjs` 扫描 `src/static/**`，
   禁止 `@petaccess/api-client`、`@petaccess/client-core`、Connected repository、
   `configureApi`、`pa_token`、`/api/v1`、`wx.login`。并断言**只有一个 fetch 调用点**（数据包读取）。
2. **产物层**：扫描 `dist-static/assets/*.js`，断言不含 `/api/v1` 与任何 Provider 密钥名。

## 4. 浏览器验收（Chrome，Playwright）

`tools/static-web/acceptance.mjs` → `artifacts/static-local-r1/network-audit/web-acceptance.json`

| 检查 | 结果 |
|---|---|
| 静态外壳在无任何 API 下渲染 | PASS |
| 空间列表渲染 | PASS |
| 列出的场所来自数据包（2 行） | PASS |
| 场所详情渲染规则 | PASS |
| 场所详情显示来源与时间 | PASS |
| 顶栏显示数据版本 | PASS |
| fixture 数据有显式横幅 | PASS |
| 宠物页无需登录可达 | PASS |
| 创建本地宠物档案 | PASS |
| 刷新后档案仍在（IndexedDB） | PASS |
| 共处偏好开关刷新后保持 | PASS |
| 首次加载后 Service Worker 激活 | PASS |
| 断网刷新仍能打开外壳并读到数据 | PASS |

截图：`artifacts/static-local-r1/screenshots/{web-mobile-01…06, web-desktop-01…02}.png`

## 5. 未验证 / 未实现

- WeChat 内置浏览器、iOS Safari、Android Chrome 的**实机**验证：`NOT_VERIFIED`。
- 子路径部署（`VITE_STATIC_BASE`）与 GitHub Pages/Cloudflare Pages：配置已支持（相对 base），
  但**未实际部署**（`BLOCKED_HUMAN`，需要账号与授权）。
- 无「首次访问前就完全离线」的能力（静态网页本质限制，已在文档声明）。
- 远程数据包更新与回滚：`DEFERRED`。

## 6. Connected Mode 回归

`pnpm --filter @petaccess/client-h5 build`（原命令、原入口）成功，产物分块与改造前一致
（`index-*.js 145.35 kB`、`PlaceView 47.65 kB` 等）。Connected 源码本轮**未修改一行**。
