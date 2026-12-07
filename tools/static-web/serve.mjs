#!/usr/bin/env node
/**
 * Zero-dependency static server for the assembled site.
 *
 * Used by the no-backend acceptance run: it serves only files, never an API.
 * Any request under /api is answered 404 on purpose, so a stray API call from the
 * client shows up as a failure instead of quietly succeeding.
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const root = resolve(REPO, process.argv[2] ?? "apps/client-h5/dist-static");
const port = Number(process.env.PORT ?? 4180);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  if (url.pathname.startsWith("/api")) {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("no API in static mode");
    return;
  }
  let path = join(root, normalize(url.pathname).replace(/^([/\\])+/, ""));
  if (!path.startsWith(root)) {
    response.writeHead(403).end("forbidden");
    return;
  }
  if (!existsSync(path) || statSync(path).isDirectory()) path = join(root, "static.html");
  if (!existsSync(path)) {
    response.writeHead(404).end("not found");
    return;
  }
  response.writeHead(200, {
    "content-type": TYPES[extname(path)] ?? "application/octet-stream",
    "cache-control": "no-cache",
  });
  createReadStream(path).pipe(response);
});

server.listen(port, () => {
  console.log(`static preview: http://127.0.0.1:${port}/ (root ${root})`);
});
