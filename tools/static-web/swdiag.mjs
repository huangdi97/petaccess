const { chromium } = await import("playwright");
const base = "http://127.0.0.1:4180";
const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await context.newPage();
page.on("console", (m) => console.log("console:", m.type(), m.text()));
page.on("requestfailed", (r) => console.log("failed:", r.url(), r.failure()?.errorText));
await page.goto(`${base}/static.html`, { waitUntil: "networkidle" });
await page.evaluate(async () => { await navigator.serviceWorker.ready; });
await page.waitForTimeout(2500);
const cacheInfo = await page.evaluate(async () => {
  const names = await caches.keys();
  const out = {};
  for (const name of names) {
    const cache = await caches.open(name);
    out[name] = (await cache.keys()).map((request) => request.url);
  }
  return out;
});
console.log("caches:", JSON.stringify(cacheInfo, null, 2));
await context.setOffline(true);
const response = await page.reload({ waitUntil: "load" }).catch((e) => ({ error: String(e) }));
console.log("reload:", response && response.error ? response.error : "ok");
await page.waitForTimeout(800);
console.log("body:", (await page.locator("body").innerText().catch(() => "")).slice(0, 200));
await browser.close();
