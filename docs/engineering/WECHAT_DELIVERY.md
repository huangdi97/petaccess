# 把小程序放进微信（交付路径）

这份文档回答一个问题：**代码在这台机器上，怎么变成微信里能打开的东西。**
不是"再装个工具点几下"的说明，而是三条可选路径、各自的前置条件，以及本机现状。

## 0. 本机现状（2026-12-08 核实）

| 事实 | 结论 |
|---|---|
| `apps/client-wechat/project.config.json` 的 `appid` 是 `touristappid` | 游客态：能本地看，**不能上传、不能生成体验版** |
| 本机 `C:\Program Files\Tencent` 下只有 `WeChat` / `Weixin`（聊天客户端） | **没有微信开发者工具**，所以没有模拟器、没有 `cli.bat` |
| npm 可达，`miniprogram-ci@2.1.31` 可安装 | 无 GUI 的交付路径可走 |

## 1. 三条路径

### A. `miniprogram-ci`（推荐：不需要 GUI，能进 CI）

腾讯官方 Node 客户端，用「代码上传密钥」直接调接口。仓库里已封装：

```bash
pnpm add -D miniprogram-ci            # 一次

WX_APPID=wx... WX_PRIVATE_KEY=./private.wx....key \
  pnpm wechat:preview                 # → artifacts/wechat-preview.png（扫码＝体验版）

WX_APPID=wx... WX_PRIVATE_KEY=./private.wx....key \
  pnpm wechat:upload --version 0.1.0  # → 上传一个版本，平台里设为体验版或送审
```

缺 AppID、仍是 `touristappid`、缺密钥、密钥路径不存在、产物没构建——脚本都会在执行前停下并说明缺什么，不会静默失败。

**已实测**：用假 AppID + 假密钥跑 `preview`，编译器确实打包了工程并调到了微信接口，返回
`get wx1234567890abcdef project attr fail: errCode -1; errMsg: empty content`——
说明链路本身是通的，只差真实凭证。

### B. 微信开发者工具 + 命令行（需要安装，但能验证渲染）

装 `微信开发者工具` 后：

```bash
"C:\Program Files (x86)\Tencent\微信web开发者工具\cli.bat" open --project D:\pa-r1\apps\client-wechat
"C:\Program Files (x86)\Tencent\微信web开发者工具\cli.bat" preview --project D:\pa-r1\apps\client-wechat --qr-output D:\pa-r1\artifacts\wx-qr.png
```

额外好处：配合 `miniprogram-automator` 可以连自动化端口，对 **真实渲染** 做断言
（我们现在只能对 WXML 标记做契约测试，见 `tests/wechat/place-fold.test.mjs`）。

### C. 手工（现状，最慢）

装开发者工具 → 导入 `apps/client-wechat` → 填 AppID → 点"上传" → 平台设为体验版。

## 2. 拿凭证的确切步骤（只有你能做）

1. 注册小程序（个人主体可以），拿到 **AppID**：`mp.weixin.qq.com → 开发管理 → 开发设置`。
2. 同一页 → `小程序代码上传` → **生成上传密钥**，下载 `private.<appid>.key`。
   这个文件只给一次，丢了只能重新生成。
3. 同一区域 → **IP 白名单**：把你的出口 IP 加进去；或临时关闭白名单（不推荐）。
4. 密钥放到仓库外或本地被忽略的位置（`.gitignore` 已忽略 `*.key`），用 `WX_PRIVATE_KEY` 指过去。
   **绝不提交密钥。**

## 3. 放进 CI（拿到凭证之后）

```yaml
- run: pnpm add -D miniprogram-ci
- run: node tools/wechat/deliver.mjs preview --qr artifacts/wx-preview.png
  env:
    WX_APPID: ${{ secrets.WX_APPID }}
    WX_PRIVATE_KEY: ${{ github.workspace }}/private.key   # 由上一步从 secret 写入临时文件
- uses: actions/upload-artifact@v4
  with: { name: wechat-preview-qr, path: artifacts/wx-preview.png }
```

注意事项：

- 把密钥写进临时文件后**在同一个 job 里删除**；
- IP 白名单需要放行 GitHub Actions 的出口 IP（不稳定），更稳的做法是自建 runner 或用平台给的固定出口；
- `upload` 成功后**不会自动送审**：提交审核要选类目、传资质，这一步必须人工在平台上确认。

## 4. 明确做不到的事

- **不能替你注册小程序、拿 AppID、生成密钥**——这些绑定主体身份。
- **不能替你提交审核**：类目（例如"工具-信息查询"）、隐私协议、资质材料都要人工判断。
- 没有 AppID 时，任何人（包括我）都无法把代码放进微信；`touristappid` 是死路。

## 5. 现状判定（2026-12-08 更新）

AppID `wx3abf3ddd170dfdc4` 已写入 `apps/client-wechat/project.config.json`；
上传密钥存放在仓库外的 `.secrets/private.wx3abf3ddd170dfdc4.key`（`.gitignore` 已忽略 `*.key` 与 `.secrets/`）。

| 步骤 | 状态 |
|---|---|
| 小程序工程可构建，包体 620.9 KB / 解压 758 KB（预算 1900） | PASS |
| 无 GUI 交付脚本 + 失败提示 | PASS（5 条守卫测试） |
| **预览二维码** | **PASS** — `artifacts/wechat-preview.png`，扫码即预览 |
| **上传版本 0.1.0** | **PASS** — `{"name":"__FULL__","size":758374}` |
| 设为体验版 / 加体验成员 | BLOCKED_HUMAN（平台界面操作，需要管理员） |
| 提交审核 | BLOCKED_HUMAN（需主体与类目判断） |
| 真机/模拟器渲染验证 | BLOCKED_EXTERNAL（本机未装开发者工具） |

复现命令（密钥路径已固定）：

```bash
WX_APPID=wx3abf3ddd170dfdc4 \
WX_PRIVATE_KEY=.secrets/private.wx3abf3ddd170dfdc4.key \
  pnpm wechat:preview
```
