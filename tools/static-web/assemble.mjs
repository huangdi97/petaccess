#!/usr/bin/env node
/**
 * Assemble a deployable static site: built SPA + published dataset side by side.
 *
 * The dataset is copied byte-for-byte and re-verified against its manifest, so a
 * built site can never ship a bundle whose files do not match the hashes the
 * client will check.
 */
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const dist = resolve(REPO, "apps/client-h5/dist-static");
const dataset = resolve(REPO, process.argv[2] ?? "datasets/public-data");
const target = join(dist, "data");

if (!existsSync(dist)) {
  console.error(`FAIL: ${dist} does not exist — run the vite static build first`);
  process.exit(1);
}
if (!existsSync(join(dataset, "manifest.json"))) {
  console.error(`FAIL: no manifest at ${dataset}`);
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(join(dataset, "manifest.json"), "utf8"));
let checked = 0;
for (const file of manifest.files) {
  const source = join(dataset, file.path);
  const raw = readFileSync(source);
  const digest = createHash("sha256").update(raw).digest("hex");
  if (digest !== file.sha256) {
    console.error(`FAIL: ${file.path} does not match the manifest hash — refusing to assemble`);
    process.exit(1);
  }
  checked += 1;
}

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(dataset, target, { recursive: true });
// Progressive enhancement assets (web app manifest, icon, service worker).
const pwaSource = resolve(REPO, "apps/client-h5/public-static");
if (existsSync(pwaSource)) cpSync(pwaSource, dist, { recursive: true });

// Precache manifest: the exact hashed assets this build produced, so the service
// worker can make an offline reload possible after one successful visit.
// Every emitted asset, not just the ones referenced by the entry HTML: route
// chunks are dynamic imports, and an offline reload would fail without them.
const assets = readdirSync(join(dist, "assets"))
  .filter((name) => /\.(js|css)$/.test(name))
  .map((name) => `./assets/${name}`);
const datasetFiles = [
  "./data/manifest.json",
  "./data/cities/index.json",
  ...manifest.files.map((file) => `./data/${file.path}`),
];
const precache = [
  "./",
  "./static.html",
  "./manifest.webmanifest",
  "./icon.svg",
  ...new Set([...assets, ...datasetFiles]),
];
writeFileSync(join(dist, "precache.json"), JSON.stringify(precache, null, 2), "utf8");

console.log(
  JSON.stringify(
    {
      ok: true,
      dist,
      dataset: {
        version: manifest.dataset_version,
        publication_status: manifest.publication_status,
        files_verified: checked,
      },
    },
    null,
    2,
  ),
);
