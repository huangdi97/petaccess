import { createServer } from "node:http";
import { join, resolve, dirname, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { ensure, digest, openRegistry } from "./registry.mjs";
const dir = dirname(fileURLToPath(import.meta.url)),
  dist = resolve(dir, "../../apps/client-h5/dist-static");
const port = Number(process.env.PORT || 4226),
  origin = "http://127.0.0.1:" + port;
const data = process.env.PA_LOCAL_DATA || join(homedir(), ".petaccess-local");
mkdirSync(data, { recursive: true, mode: 0o700 });
const importedPath = join(data, "import-owner");
if (!existsSync(importedPath))
  writeFileSync(importedPath, randomBytes(32).toString("hex"), { mode: 0o600, flag: "wx" });
const importedOwner = readFileSync(importedPath, "utf8");
const admin = randomBytes(32).toString("hex");
const json = (p) => JSON.parse(readFileSync(join(dist, "data", p + ".json"), "utf8"));
const cities = Object.fromEntries(
  json("manifest").supported_cities.map(({ city_id: id }) => [
    id,
    Object.fromEntries(
      ["places", "zones", "rules"].map((k) => [k, json("cities/" + id + "/" + k)]),
    ),
  ]),
);
const reg = openRegistry(join(data, "inbox.sqlite"), cities);
const mime = {
  ".svg": "image/svg+xml",
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html",
  ".json": "application/json",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};
function processImage(kind, input) {
  const res = spawnSync(process.env.PYTHON || "python", [join(dir, "media.py"), kind], {
    input,
    windowsHide: true,
    maxBuffer: 1200000,
  });
  ensure(res.status === 0 && res.stdout.length, "无法处理图片，请检查格式、大小及本机组件");
  return res.stdout;
}
function attachment(a) {
  if (!a) return null;
  const raw = Buffer.from(a.data, "base64");
  ensure(a.hash === digest(raw), "图片不完整");
  return { hash: a.hash, data: processImage("clean", raw).toString("base64") };
}
const rates = new Map();
const server = createServer(async (req, res) => {
  const send = (type, payload) => {
    res.writeHead(200, { "content-type": type + "; charset=utf-8" });
    res.end(payload);
  };
  const reply = (v) => send("application/json", JSON.stringify(v));
  res.setHeader("cache-control", "no-store");
  res.setHeader("x-content-type-options", "nosniff");
  res.setHeader("referrer-policy", "no-referrer");
  res.setHeader("x-frame-options", "DENY");
  try {
    ensure(
      req.headers.host === "127.0.0.1:" + port &&
        (!req.headers.origin || req.headers.origin === origin),
      "限本机同源访问",
    );
    const url = new URL(req.url, origin),
      path = url.pathname;
    if (req.method === "POST") {
      ensure(
        path === "/community/visit" &&
          req.headers.origin === origin &&
          req.headers["content-type"] === "application/json",
      );
      let n = 0;
      const chunks = [];
      for await (const part of req) {
        n += part.length;
        ensure(n < 790000, "文件过大");
        chunks.push(part);
      }
      const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      const { action, id, packet } = body,
        key = req.headers.authorization?.slice(7) ?? "";
      if (action === "receive") {
        const minute = Math.floor(Date.now() / 60000);
        if (!rates.has(minute)) rates.clear();
        rates.set(minute, (rates.get(minute) ?? 0) + 1);
        ensure(rates.get(minute) < 61, "提交过快，请稍后再试");
        return reply(reg.receive(packet, key, attachment(body.picture)));
      }
      if (action === "status") return reply(reg.read(id, key));
      if (action === "withdraw") return reply(reg.withdraw(id, key));
      ensure(key === admin, "需要管理员凭据");
      if (action === "queue")
        return reply(
          reg.all().map((r) => ({
            ...r,
            picture: !!r.picture,
            history: reg.history(r.id),
            receipt: reg.receipt(r),
          })),
        );
      if (action === "import") return reply(reg.receive(packet, importedOwner));
      if (action === "photo")
        return reply({ data: reg.all().find((r) => r.id === id)?.picture?.data });
      if (action === "review") return reply(reg.review(body));
      if (action === "remove") return reply(reg.withdraw(id, importedOwner));
      throw Error("未知操作");
    }
    ensure(req.method === "GET");
    if (path === "/community/news") return reply(reg.feed(url.searchParams.get("place")));
    if (path === "/community/qr") {
      const id = url.searchParams.get("place");
      ensure(Object.values(cities).some((c) => c.places.some((p) => p.place_id === id)));
      const base = process.env.PA_PUBLIC_WEB || origin + "/static.html";
      ensure(!process.env.PA_PUBLIC_WEB || /^https:\/\/[\w.-]+\/[\w./-]*$/.test(base));
      return send("image/png", processImage("qr", base + "#/place/" + id));
    }
    if (path === "/community/admin")
      return send("text/html", readFileSync(join(dir, "admin.html")));
    if (path === "/community/port.js")
      return send("text/javascript", readFileSync(join(dir, "port.js")));
    if (path === "/" || path === "/static.html")
      return send(
        "text/html",
        readFileSync(join(dist, "static.html"), "utf8").replace(
          "</head>",
          '<script src="/community/port.js"></script></head>',
        ),
      );
    const file = resolve(dist, "." + path);
    if (!file.startsWith(dist + sep) || !existsSync(file)) {
      res.writeHead(404);
      return res.end();
    }
    send(mime[extname(file)] || "application/octet-stream", readFileSync(file));
  } catch (e) {
    res.writeHead(400, { "content-type": "application/json" });
    res.end(
      JSON.stringify({ error: /^[\u4e00-\u9fff]/.test(e.message) ? e.message : "请核对请求内容" }),
    );
  }
});
server.listen(port, "127.0.0.1", () => {
  const dest = join(data, "open-review.html");
  writeFileSync(
    dest,
    '<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer"><a href="' +
      origin +
      "/community/admin#" +
      admin +
      '">进入本机审核台，请勿分享此文件</a>',
    { mode: 0o600 },
  );
  console.log("PetAccess", origin, "审核台", dest);
});
