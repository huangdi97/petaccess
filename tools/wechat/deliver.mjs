#!/usr/bin/env node
/**
 * 小程序交付：preview 出体验版二维码，upload 上传一个可送审的版本。
 *
 * 为什么需要它：本机没有微信开发者工具，也不该把"点开 GUI 再点上传"当成流程。
 * miniprogram-ci 是腾讯官方的 Node 客户端，用「小程序代码上传密钥」在无 GUI 的
 * 情况下完成预览与上传——这也正是 CI 里跑的那条路。
 *
 * 需要的三样东西（缺一样都会在执行前停下，并说明缺什么）：
 *   WX_APPID      已注册小程序的 AppID（不是 touristappid）
 *   WX_PRIVATE_KEY  private.<appid>.key 的路径
 *   miniprogram-ci  依赖（pnpm add -D miniprogram-ci）
 *
 * 用法：
 *   WX_APPID=wx1234567890abcdef WX_PRIVATE_KEY=./apps/client-wechat/private.wx123.key \
 *     node tools/wechat/deliver.mjs preview
 *   ... upload --version 1.0.0 --desc "首个体验版"
 */
import { existsSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const REPO = join(here, "../..");
const PROJECT = join(REPO, "apps/client-wechat");

const args = process.argv.slice(2);
const command = args[0];
const flag = (name, fallback = "") => {
  const at = args.indexOf(`--${name}`);
  return at >= 0 && args[at + 1] ? args[at + 1] : fallback;
};

function fail(message, hint) {
  console.error(`✗ ${message}`);
  if (hint) console.error(`  ${hint}`);
  process.exit(1);
}

if (!["preview", "upload"].includes(command)) {
  fail("用法：node tools/wechat/deliver.mjs <preview|upload>", "preview 出二维码，upload 上传版本");
}

const appid = (process.env.WX_APPID ?? "").trim();
const privateKey = (process.env.WX_PRIVATE_KEY ?? "").trim();

if (!appid) {
  fail(
    "缺少 WX_APPID",
    "touristappid 只能本地预览，不能上传。请在 https://mp.weixin.qq.com → 开发管理 → 开发设置 里看 AppID。",
  );
}
if (appid === "touristappid") {
  fail(
    "WX_APPID 仍是 touristappid",
    "游客态无法上传/生成体验版。需要已注册的小程序 AppID（个人主体也可以）。",
  );
}
if (!privateKey) {
  fail(
    "缺少 WX_PRIVATE_KEY",
    "在 mp.weixin.qq.com → 开发管理 → 开发设置 → 小程序代码上传 → 生成密钥，下载 private.<appid>.key 并填它的路径。",
  );
}
const keyPath = resolve(REPO, privateKey);
if (!existsSync(keyPath) || statSync(keyPath).isDirectory()) {
  fail(`找不到密钥文件：${keyPath}`, "密钥只下载一次，丢了只能重新生成；不要把它提交进仓库。");
}

const projectConfig = join(PROJECT, "project.config.json");
if (!existsSync(projectConfig)) {
  fail(`缺少 ${projectConfig}`, "先运行 node tools/wechat/build.mjs 生成小程序工程。");
}
const built = join(PROJECT, "miniprogram/app.json");
if (!existsSync(built)) {
  fail("小程序产物不存在：apps/client-wechat/miniprogram", "先运行 node tools/wechat/build.mjs。");
}

let ci;
try {
  ci = (await import("miniprogram-ci")).default;
} catch (error) {
  fail(
    "未安装 miniprogram-ci",
    `pnpm add -D miniprogram-ci（或在本机临时目录安装后用 NODE_PATH 指向它）。原因：${error instanceof Error ? error.message : String(error)}`,
  );
}

const project = new ci.Project({
  appid,
  type: "miniProgram",
  projectPath: PROJECT,
  privateKeyPath: keyPath,
  ignores: ["node_modules/**/*"],
});

const setting = { es6: true, minify: true, autoPrefixWXSS: true };
const onProgressUpdate = (task) => {
  if (typeof task === "string") console.log(`  · ${task}`);
};

try {
  if (command === "preview") {
    const dest = resolve(REPO, flag("qr", "artifacts/wechat-preview.png"));
    await ci.preview({
      project,
      desc: flag("desc", "本地预览"),
      setting,
      qrcodeFormat: "image",
      qrcodeOutputDest: dest,
      onProgressUpdate,
    });
    console.log(`✓ 预览二维码：${dest}`);
    console.log("  用微信扫码 → 打开的是体验版（不是正式版），有效期由平台控制。");
  } else {
    const version = flag("version");
    if (!version) fail("upload 需要 --version", "例如 --version 0.1.0");
    const result = await ci.upload({
      project,
      version,
      desc: flag("desc", `PetAccess ${version}`),
      setting,
      onProgressUpdate,
    });
    console.log(`✓ 已上传版本 ${version}`);
    console.log(`  ${JSON.stringify(result)}`);
    console.log(
      "  下一步：mp.weixin.qq.com → 版本管理 → 设为体验版或提交审核（提交审核需人工确认类目与资质）。",
    );
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  fail(
    `微信接口返回失败：${message}`,
    "常见原因：AppID 与密钥不匹配、IP 白名单未登记、或该版本已在上传中。",
  );
}
