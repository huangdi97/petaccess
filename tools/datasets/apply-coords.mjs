#!/usr/bin/env node
/**
 * 把「坐标补丁」写进候选登记表。
 *
 * 真正的输入是 `datasets/fixtures/dev-registry.json`；`datasets/public-data` 每次
 * `pnpm data:build` 都会被重写，所以坐标必须改登记表，不能改产物。
 *
 * 补丁来源：`datasets/registry/<city>-coords.json`
 *   - 由 tools/datasets/geocode-osm.mjs 生成（OSM/Nominatim）
 *   - 或由 tools/geo-pick 人工点选生成（num 人工，source_id 用 sz-src-manual-pick）
 *
 * 用法：node tools/datasets/apply-coords.mjs --city shenzhen
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const city = args[args.indexOf("--city") + 1] ?? "shenzhen";
const repo = join(import.meta.dirname, "..", "..");
const patchArg = args.indexOf("--patch");
const patchPath =
  patchArg >= 0
    ? join(repo, args[patchArg + 1])
    : join(repo, "datasets", "registry", `${city}-coords.json`);
const registryPath = join(repo, "datasets", "fixtures", "dev-registry.json");

const patch = JSON.parse(readFileSync(patchPath, "utf8"));
const registry = JSON.parse(readFileSync(registryPath, "utf8"));

const source = patch.source;
const byPlace = new Map(Object.entries(patch.places ?? {}));
let patched = 0;
let missingSource = 0;

for (const candidate of registry.candidates) {
  const place = candidate.place;
  const hit = byPlace.get(place.place_id);
  if (!hit) continue;

  // 一个城市里 source_id 必须唯一：同一条外部来源按场所加后缀发布（与 S1..S30 的惯例一致）。
  const slug = String(candidate.candidate_id ?? place.place_id).replace(/^sz-candidate-/, "");
  const perPlaceId = `${source.source_id}-${slug}`;
  place.location = { lat: hit.lat, lng: hit.lng };
  place.coordinate_source = perPlaceId;

  if (!candidate.sources.some((entry) => entry.source_id === perPlaceId)) {
    candidate.sources.push({ ...source, source_id: perPlaceId });
  }
  patched += 1;
  byPlace.delete(place.place_id);
}

if (byPlace.size > 0) {
  missingSource = byPlace.size;
  for (const id of byPlace.keys()) console.warn(`  ! 补丁里的场所 ${id} 不在候选登记表中`);
}

writeFileSync(registryPath, JSON.stringify(registry, null, 2) + "\n", "utf8");
console.log(
  JSON.stringify({ city, patched, source: source.source_id, unapplied: missingSource }, null, 1),
);
