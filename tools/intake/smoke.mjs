import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync, mkdtempSync } from "node:fs";
import assert from "node:assert/strict";
const data = mkdtempSync(join(tmpdir(), "pa-intake-"));
const port = String(4400 + Math.floor(Math.random() * 200)),
  origin = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["--experimental-strip-types", "tools/intake/server.mjs"], {
  windowsHide: true,
  env: { ...process.env, PORT: port, PA_LOCAL_DATA: data },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("server failed");
    }),
  ]);
  browser = await chromium.launch({ channel: "chrome" });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "zh-CN" });
  const p = await ctx.newPage();
  p.setDefaultTimeout(9000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const btn = (page, name) => page.getByRole("button", { name, exact: true }).first().click();
  const place = JSON.parse(
    readFileSync("apps/client-h5/dist-static/data/cities/demo/places.json", "utf8"),
  ).find((x) => x.category === "restaurant").place_id;
  await p.goto(origin + "/static.html#/contribute?place=" + place);
  const form = p.locator(".journal");
  await form.waitFor();
  await p.getByText("进入", { exact: true }).first().click();
  assert.equal(await form.locator("select").first().inputValue(), place);
  await btn(p, "仅存本机");
  await p.getByText("编辑与补充", { exact: true }).waitFor();
  await p.reload();
  await p.locator(".journal .row button").nth(1).click();
  await btn(p, "编辑与补充");
  await btn(p, "预览送审内容");
  const send = p.getByRole("button", { name: "送到本机审核台" });
  assert.ok(await send.isDisabled());
  await form.locator("summary").first().click();
  const png = await p.screenshot();
  await p
    .locator("input[type=file]")
    .setInputFiles({ name: "fake.png", mimeType: "image/png", buffer: png });
  await form.locator("canvas").click();
  await btn(p, "确认仅供审核");
  await p.getByText(/已确认处理后的图片/).waitFor();
  for (const input of await form.locator("input[type=checkbox]").all()) await input.check();
  await send.click();
  await p.getByText(/收件回执/).waitFor();
  await p.getByText(/审核附件 · 已收到/).waitFor();
  const admin = await ctx.newPage();
  admin.setDefaultTimeout(7000);
  const entry = readFileSync(join(data, "open-review.html"), "utf8").match(/href="([^"]+)"/)[1];
  await admin.goto(entry);
  const review = async (status) => {
    const f = admin.locator("#detail form").first();
    await f.locator("input").nth(0).fill("虚构核验人");
    await f.locator("select").selectOption(status);
    await f.locator("input").nth(1).fill("已核实，仅测试");
    if (status === "published") {
      await f.locator("textarea").fill("测试时在露台看见一只犬");
      await f.locator("input").nth(3).fill("虚构测试");
      await f.locator("input[type=checkbox]").check();
    }
    await f.locator("button").click();
    await admin
      .locator("h2")
      .filter({ hasText: status === "approved" ? "采纳待发布" : "发布摘要" })
      .first()
      .waitFor();
  };
  await review("approved");
  await review("published");
  await btn(p, "刷新回执");
  await p.getByText(/看到动物 · 已发布/).waitFor();
  const detail = await ctx.newPage();
  detail.setDefaultTimeout(9000);
  await detail.goto(origin + "/static.html#/place/" + place);
  await detail.getByText("测试时在露台看见一只犬", { exact: true }).first().waitFor();
  await btn(detail, "场所二维码");
  await detail
    .locator(".community img")
    .first()
    .evaluate((img) => img.decode());
  p.once("dialog", (d) => d.accept());
  await btn(p, "撤回提交");
  await p.getByText(/看到动物 · 已撤回/).waitFor();
  await btn(detail, "刷新本机摘要");
  await detail
    .getByText("测试时在露台看见一只犬", { exact: true })
    .first()
    .waitFor({ state: "detached" });
  await p.goto(origin + "/static.html#/contribute?lead=sz-lead-1");
  await p.getByText("餐厅", { exact: true }).first().waitFor();
  assert.match(await p.getByLabel("门店线索").inputValue(), /至正潮菜/);
  assert.ok(await form.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  assert.deepEqual(errors, []);
  console.log(
    "PASS mobile draft, resume, consent, redaction, receipt, review, release, QR, withdrawal, leads",
  );
} finally {
  await browser?.close();
  server.kill();
}
