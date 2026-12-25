#!/usr/bin/env node
/**
 * Static-channel quality gates that need no browser:
 *   - bundle size and entry-asset budgets
 *   - precache completeness (offline reload must not point at a missing file)
 *   - authored mini-program files vs the built miniprogram/ (byte parity)
 *   - presence of the geometry/a11y contract baseline
 *
 * Deliberately fail-closed: a missing build is a FAIL, never a skip.
 * Browser-driven geometry/a11y checks live in visual-contract.mjs.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const DIST = join(REPO, "apps/client-h5/dist-static");
const WECHAT = join(REPO, "apps/client-wechat");
const BASELINE = join(REPO, "tools/static-web/visual-contract.json");

const TOTAL_BUDGET = 3_000_000;
const ENTRY_BUDGET = 400_000;
const MIN_PRECACHE = 60;

const checks = [];
function check(name, ok, detail) {
  checks.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
}

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

// 1. Bundle budget
const files = walk(DIST);
const total = files.reduce((sum, file) => sum + statSync(file).size, 0);
check("dist-static exists", files.length > 0, `${files.length} files`);
check("bundle within 3 MB", total > 0 && total <= TOTAL_BUDGET, `${(total / 1024).toFixed(1)} KB`);

// 2. Entry assets: only what static.html actually pulls in, not every lazy chunk.
const html = existsSync(join(DIST, "static.html"))
  ? readFileSync(join(DIST, "static.html"), "utf8")
  : "";
const entryRefs = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+\.(?:js|css))"/g)].map(
  (match) => match[1],
);
const entryBytes = entryRefs.reduce((sum, ref) => {
  const path = join(DIST, ref);
  return sum + (existsSync(path) ? statSync(path).size : 0);
}, 0);
check(
  "entry assets within 400 KB",
  entryRefs.length > 0 && entryBytes <= ENTRY_BUDGET,
  `${entryRefs.length} refs, ${(entryBytes / 1024).toFixed(1)} KB`,
);

// 3. Precache integrity
const precachePath = join(DIST, "precache.json");
const precache = existsSync(precachePath) ? JSON.parse(readFileSync(precachePath, "utf8")) : null;
const missing = Array.isArray(precache)
  ? precache.filter((entry) => !existsSync(join(DIST, entry)))
  : ["precache.json"];
check(
  "every precache path exists",
  Array.isArray(precache) && missing.length === 0,
  missing.length ? missing.join(", ") : `${precache?.length ?? 0} paths`,
);
check(
  "precache did not silently shrink",
  Array.isArray(precache) && precache.length >= MIN_PRECACHE,
  `${precache?.length ?? 0} >= ${MIN_PRECACHE}`,
);

// 4. Mini program authored files must equal the built package byte-for-byte.
// src/core/*.ts is compiled into shared/core.js and is intentionally excluded.
const mapping = [
  ["src/app", ""],
  ["src/pages", "pages"],
  ["src/assets/tabs", "assets/tabs"],
  ["src/assets/placeholders", "placeholders"],
];
const drift = [];
let compared = 0;
for (const [sourceDir, targetDir] of mapping) {
  for (const file of walk(join(WECHAT, sourceDir))) {
    const rel = relative(join(WECHAT, sourceDir), file);
    const target = join(WECHAT, "miniprogram", targetDir, rel);
    compared++;
    if (!existsSync(target)) {
      drift.push(`${relative(REPO, file)} -> missing ${relative(REPO, target)}`);
      continue;
    }
    if (!readFileSync(file).equals(readFileSync(target)))
      drift.push(`${relative(REPO, file)} differs`);
  }
}
check(
  "mini-program src and build are byte-identical",
  compared > 0 && drift.length === 0,
  drift.length ? drift.slice(0, 6).join(" | ") : `${compared} files`,
);

// 5. Contract baseline must be present and non-trivial.
const contract = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, "utf8")) : null;
check(
  "visual/a11y contract baseline present",
  Boolean(contract && contract.cases?.length >= 4),
  `${contract?.cases?.length ?? 0} cases`,
);

const failed = checks.filter((item) => !item.ok);
console.log(JSON.stringify({ checks: checks.length, failed: failed.length }, null, 2));
process.exit(failed.length === 0 ? 0 : 1);
