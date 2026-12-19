#!/usr/bin/env node
/**
 * 补齐坐标：用 OpenStreetMap 的 Nominatim 查每个缺坐标的场所，只接受
 * 「名字完全相同 + 结果在深圳」的命中，其余一律留空并写进报告。
 *
 * Nominatim 的使用政策要求：每次请求之间至少间隔 1 秒，且带可识别的 User-Agent。
 * 这里都遵守；因此一个城市十几条查询要跑二十秒左右。
 *
 * 用法：
 *   node tools/datasets/geocode-osm.mjs --city shenzhen            # 只出报告，不改数据
 *   node tools/datasets/geocode-osm.mjs --city shenzhen --apply    # 写回 places.json / sources.json
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const city = args[args.indexOf("--city") + 1] ?? "shenzhen";
const apply = args.includes("--apply");
const root = join(import.meta.dirname, "..", "..");
const dir = join(root, "datasets", "public-data", "cities", city);
const registryDir = join(root, "datasets", "registry");
const SOURCE_ID = `sz-src-osm-nominatim`;
const UA = "petaccess-dataset-import/0.1 (local development; contact: local)";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const readJson = (name) => JSON.parse(readFileSync(join(dir, name), "utf8"));
const places = readJson("places.json");

/**
 * Node 的内置 fetch 不走系统代理，所以在设了代理的机器上会直接超时。
 * 先直连；失败就交给系统 curl —— 它认系统代理，也认 HTTPS_PROXY。
 */
async function fetchJson(url) {
  try {
    const response = await fetch(url, { headers: { "User-Agent": UA } });
    if (response.ok) return response.json();
  } catch {
    // fall through to curl
  }
  const proxy = process.env.HTTPS_PROXY ?? process.env.https_proxy;
  const args = ["-sSL", "--max-time", "25", "-A", UA, "-H", "Accept: application/json"];
  if (proxy) args.push("-x", proxy);
  args.push(url);
  const body = execFileSync("curl", args, { encoding: "utf8" });
  return JSON.parse(body);
}

async function lookup(query) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "5");
  url.searchParams.set("accept-language", "zh");
  return fetchJson(url.toString());
}

const names = (place) => [place.display_name, ...(place.aliases ?? [])];

function pick(place, results) {
  for (const result of results) {
    const inShenzhen = result.display_name?.includes("深圳");
    const sameName = names(place).includes(result.name);
    if (inShenzhen && sameName) return result;
  }
  return null;
}

const matches = [];
const missed = [];

for (const place of places) {
  if (place.location != null) continue;
  let results = [];
  try {
    results = await lookup(`${place.display_name} 深圳`);
  } catch (error) {
    missed.push({
      place_id: place.place_id,
      name: place.display_name,
      reason: `请求失败：${error.message}`,
    });
    await sleep(1100);
    continue;
  }
  const hit = pick(place, results);
  if (hit) {
    matches.push({
      place_id: place.place_id,
      name: place.display_name,
      lat: Number(Number(hit.lat).toFixed(6)),
      lon: Number(Number(hit.lon).toFixed(6)),
      osm_type: hit.osm_type,
      osm_id: hit.osm_id,
      matched_name: hit.name,
      display_name: hit.display_name,
      category: hit.category,
      type: hit.type,
    });
  } else {
    missed.push({
      place_id: place.place_id,
      name: place.display_name,
      reason: results.length ? "有结果但没有同名命中" : "没有任何结果",
      saw: results.slice(0, 3).map((r) => `${r.name} (${r.type})`),
    });
  }
  await sleep(1100);
}

const today = new Date().toISOString().slice(0, 19);
const report = {
  city,
  generated_at: today,
  source: "OpenStreetMap contributors, ODbL 1.0",
  matched: matches,
  unmatched: missed,
};
writeFileSync(
  join(registryDir, `${city}-geocode-osm-report.json`),
  JSON.stringify(report, null, 2) + "\n",
  "utf8",
);

if (apply && matches.length > 0) {
  const patchFile = join(registryDir, `${city}-coords.json`);
  const existing = existsSync(patchFile) ? JSON.parse(readFileSync(patchFile, "utf8")) : {};
  const patch = {
    city,
    generated_at: today,
    method: "tools/datasets/geocode-osm.mjs（Nominatim：名字完全相同且在深圳）",
    source: existing.source ?? {
      source_id: SOURCE_ID,
      source_type: "external_web_reference",
      title: "OpenStreetMap / Nominatim（ODbL 1.0）",
      url: "https://www.openstreetmap.org/copyright",
      issuer: "OpenStreetMap contributors",
      directness: "direct",
      scope: "深圳",
      issued_at: today,
      retrieved_at: today,
      rights: "open_license",
      issuer_verification: "not_verified_by_this_import",
      evidence_strength: "external_reference",
    },
    places: { ...(existing.places ?? {}) },
  };
  for (const match of matches) {
    patch.places[match.place_id] = {
      display_name: match.name,
      lat: match.lat,
      lng: match.lon,
      osm_type: match.osm_type,
      osm_id: match.osm_id,
      matched_name: match.matched_name,
      matched_display_name: match.display_name,
    };
  }
  writeFileSync(patchFile, JSON.stringify(patch, null, 2) + "\n", "utf8");
  console.log(
    `  已写入 ${patchFile}；接着跑 node tools/datasets/apply-coords.mjs --city ${city}，再 pnpm data:build`,
  );
}

console.log(
  JSON.stringify(
    {
      city,
      matched: matches.length,
      unmatched: missed.length,
      applied: apply && matches.length > 0,
    },
    null,
    1,
  ),
);
for (const m of matches)
  console.log(
    `  ✓ ${m.name} -> ${m.lat},${m.lon}  [${m.osm_type}/${m.osm_id}] ${m.display_name.slice(0, 60)}`,
  );
for (const m of missed)
  console.log(`  ✗ ${m.name} — ${m.reason}${m.saw?.length ? "；看到：" + m.saw.join("、") : ""}`);
