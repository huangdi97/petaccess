#!/usr/bin/env node
/**
 * 图片候选：在 Wikimedia Commons 按场所名搜索可自由使用的照片，只产出「候选清单」，
 * 不写 media.json —— 图片必须由人看过之后再收录，并且每张都要带授权与署名。
 *
 * 为什么停在候选：
 *   - media 记录要求 rights / license / attribution / reviewer / reviewed_at，
 *     自动填一个没看过的图，等于伪造审核。
 *   - 选哪张是判断，不是程序能替人做的决定。
 *
 * 用法：node tools/datasets/fetch-commons-media.mjs --city shenzhen
 * 输出：datasets/registry/<city>-media-candidates.json
 *       docs/reports/<CITY>_MEDIA_CANDIDATES.md
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const args = process.argv.slice(2);
const city = args[args.indexOf("--city") + 1] ?? "shenzhen";
const repo = join(import.meta.dirname, "..", "..");
const cityDir = join(repo, "datasets", "public-data", "cities", city);
const registryDir = join(repo, "datasets", "registry");
const reportsDir = join(repo, "docs", "reports");
const UA = "petaccess-dataset-import/0.1 (local development)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ALLOWED = /^(CC0|Public domain|CC BY(-SA)? [\d.]+|CC BY-SA [\d.]+)$/i;

function fetchJson(url) {
  try {
    const out = execFileSync(
      "curl",
      [
        "-sSL",
        "--max-time",
        "25",
        "-A",
        UA,
        "-H",
        "Accept: application/json",
        ...(process.env.HTTPS_PROXY ? ["-x", process.env.HTTPS_PROXY] : []),
        url,
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
    return JSON.parse(out);
  } catch (error) {
    return { error: String(error.message ?? error).slice(0, 120) };
  }
}

const strip = (html) => (html ?? "").replace(/<[^>]+>/g, "").trim();

const places = JSON.parse(readFileSync(join(cityDir, "places.json"), "utf8"));
const candidates = [];

for (const place of places) {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("generator", "search");
  url.searchParams.set("gsrsearch", place.display_name);
  url.searchParams.set("gsrnamespace", "6");
  url.searchParams.set("gsrlimit", "3");
  url.searchParams.set("prop", "imageinfo");
  url.searchParams.set("iiprop", "url|extmetadata");
  url.searchParams.set("iiurlwidth", "800");
  url.searchParams.set("format", "json");

  let payload = fetchJson(url.toString());
  for (let attempt = 0; attempt < 2 && payload?.error; attempt += 1) {
    await sleep(6000);
    payload = fetchJson(url.toString());
  }
  const pages = Object.values(payload?.query?.pages ?? {});
  const kept = [];
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const meta = info.extmetadata ?? {};
    const license = strip(meta.LicenseShortName?.value);
    if (!ALLOWED.test(license)) continue;
    kept.push({
      title: page.title,
      thumb_url: info.thumburl ?? null,
      file_url: info.url ?? null,
      description_url: info.descriptionurl ?? null,
      license,
      license_url: strip(meta.LicenseUrl?.value) || null,
      artist: strip(meta.Artist?.value) || null,
      credit: strip(meta.Credit?.value) || null,
    });
  }
  candidates.push({
    place_id: place.place_id,
    display_name: place.display_name,
    search_error: payload?.error ?? null,
    candidates: kept,
  });
  await sleep(2000);
}

const output = {
  city,
  generated_at: new Date().toISOString().slice(0, 19),
  note: "候选清单：人工挑选、确认授权与署名的照片，才写进 media.json。",
  source_proposal: {
    source_id: `sz-src-wikimedia-commons`,
    source_type: "external_web_reference",
    title: "Wikimedia Commons（自由许可）",
    url: "https://commons.wikimedia.org/",
    issuer: "Wikimedia Commons contributors",
    rights: "open_license",
  },
  places: candidates,
};
writeFileSync(
  join(registryDir, `${city}-media-candidates.json`),
  JSON.stringify(output, null, 2) + "\n",
  "utf8",
);

mkdirSync(reportsDir, { recursive: true });
const lines = [
  `# ${city} 图片候选（Wikimedia Commons）`,
  "",
  "> 只读报告。候选不等于已采用：每张图要人工看过、确认内容对得上、记下授权与署名，才写进 `media.json`。",
  "",
  `生成时间：${output.generated_at}`,
  "",
];
for (const entry of candidates) {
  lines.push(`## ${entry.display_name}`);
  if (entry.search_error) lines.push(`- 搜索失败：${entry.search_error}`);
  if (entry.candidates.length === 0 && !entry.search_error) lines.push("- 没有自由许可的候选。");
  for (const item of entry.candidates) {
    lines.push(`- **${item.title}** — ${item.license} · ${item.artist ?? "作者未记录"}`);
    if (item.thumb_url) lines.push(`  ![候选](${item.thumb_url})`);
    if (item.description_url) lines.push(`  来源页：${item.description_url}`);
  }
  lines.push("");
}
writeFileSync(
  join(reportsDir, `${city.toUpperCase()}_MEDIA_CANDIDATES.md`),
  lines.join("\n"),
  "utf8",
);

const total = candidates.reduce((sum, entry) => sum + entry.candidates.length, 0);
console.log(JSON.stringify({ city, places: candidates.length, total_candidates: total }, null, 1));
for (const entry of candidates)
  console.log(
    `  ${entry.candidates.length} × ${entry.display_name}${entry.search_error ? " (err " + entry.search_error + ")" : ""}`,
  );
