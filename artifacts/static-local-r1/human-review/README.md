# Human review — static-local-r1

需要你本人确认的，只有**视觉与产品取舍**；工程门禁已由自动化证据覆盖。

## 1. 先看这几张图

| 文件 | 看什么 |
|---|---|
| `screenshots/web-mobile-01-discovery.png` | 首屏是否回答：这是什么 / 能查什么 / 从哪开始 / 是否可信 / 要不要登录 |
| `screenshots/web-mobile-02-spaces.png` | 列表是否是一等公民（无地图也能浏览），是否有「评分感」 |
| `screenshots/web-mobile-03-place.png` | 规则 / 现场 / 来源 / 判断的层级是否清楚，未知是否被说清 |
| `screenshots/web-mobile-05-pets-filled.png` | 宠物档案是否有实际用途（驱动判断），而不是孤立 CRUD |
| `screenshots/web-mobile-06-mine.png` | 偏好是否是「个人过滤」而不是「场所评价」 |
| `screenshots/web-desktop-01-discovery.png` | 桌面端是否仍是编辑式排版，而不是卡片墙 |
| （离线态未截图，但 `web-acceptance.json` 有 `E:reload while offline` = PASS） | 断网刷新 |

## 2. 必须接受或拒绝的取舍

1. **静态渠道 IA 与 Connected 不同**：静态是 发现/空间/记录/宠物/我的；Connected 仍是 首页/地图/贡献/我的（ADR-036）。
   统一成一个视图层是后续工作。**接受 / 拒绝？**
2. **随包数据是虚构夹具**（`publication_status=development_fixture`），界面上处处标注。
   真实 23 条已批准候选**未发布**，因为在发布前需要逐条补齐一手来源与权利状态，并且需要你明确授权对外发布。
   **是否授权发布真实数据（需要先补来源）？**
3. **本地引擎只移植了 `evaluator.py`**，没有移植 `v05_resolver.py` 的层级/法条语义。
   结果是复杂场所可能更保守（更多「信息不足」），不会更宽松。**接受这个范围吗？**
4. **小程序没有真机/DevTools 验证**，只有构建 + 核心逻辑测试。**是否要求先做真机验收？**

## 3. 如何自己复现

```bash
pnpm install
pnpm data:build && pnpm data:validate
pnpm build:web:static
pnpm preview:web:static        # http://127.0.0.1:4180/static.html
pnpm accept:web:static         # 13 项浏览器检查 + 截图
node apps/client-wechat/../..//tools/wechat/build.mjs   # 小程序构建
pnpm test:static-local
```

## 4. 视觉判定记录（待填）

| 项 | 结论 | 备注 |
|---|---|---|
| 首屏信息密度 | | |
| 场所详情层级 | | |
| 是否出现「评分/黑名单」感 | | |
| 移动端可单手完成主任务 | | |
| 桌面端是否过度卡片化 | | |
