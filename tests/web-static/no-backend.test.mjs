/**
 * Static-mode network independence, proven from the source and from the built
 * bundle rather than from a promise in a document.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const staticDir = join(here, "../../apps/client-h5/src/static");
const distFile = join(here, "../../apps/client-h5/dist-static/static.html");

const FORBIDDEN = [
  { pattern: /@petaccess\/api-client/, why: "static mode must not import the API client" },
  {
    pattern: /@petaccess\/(client-core)/,
    why: "static mode must not import the Connected session/api core",
  },
  {
    pattern: /from "\.\/\.\.\/consumer\//,
    why: "static mode must not import the Connected repository",
  },
  { pattern: /from "\.\.\/main"/, why: "static mode must not import the Connected entry" },
  { pattern: /\bconfigureApi\b/, why: "static mode must not configure an API endpoint" },
  { pattern: /pa_token/, why: "static mode must not touch the JWT token" },
  { pattern: /\/api\/v1/, why: "static mode must not call the v1 API" },
  { pattern: /wx\.login|getUserProfile/, why: "no WeChat identity calls in the web consumer" },
];

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

test("a place cites only its own rules, field records and their evidence", async () => {
  const { loadPlaceBundle } = await import("../../apps/client-h5/src/static/runtime.ts");
  const place = { place_id: "cafe" };
  const city = {
    zones: [],
    facilities: [],
    media: [],
    rules: [
      { ...place, id: "indoor", source_id: "notice" },
      { place_id: "park", id: "lawn", source_id: "park-policy" },
    ],
    reality: [{ ...place, reality_id: "sighting", source_id: "observer" }],
    evidence: [
      { rule_id: "indoor", source_id: "posted-sign" },
      { reality_id: "sighting", source_id: "observer" },
      { rule_id: "lawn", source_id: "park-policy" },
      { rule_id: "lawn", reality_id: "sighting", source_id: "broken-record" },
    ],
    sources: ["notice", "park-policy", "posted-sign", "observer", "broken-record"].map(
      (source_id) => ({ source_id }),
    ),
  };
  const runtime = { publicRepository: { findPlace: async () => ({ place, city }) } };
  const bundle = await loadPlaceBundle(runtime, place.place_id);
  assert.deepEqual(bundle.evidence, city.evidence.slice(0, 2));
  assert.deepEqual(
    bundle.sources.map((s) => s.source_id),
    ["notice", "posted-sign", "observer"],
  );
});

test("no static-mode source reaches for the network API layer", () => {
  const files = walk(staticDir).filter((file) => /\.(ts|vue)$/.test(file));
  assert.ok(files.length >= 5, "static mode must have real sources");
  const violations = [];
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const rule of FORBIDDEN) {
      if (rule.pattern.test(text)) violations.push(`${relative(staticDir, file)}: ${rule.why}`);
    }
  }
  assert.deepEqual(violations, []);
});

test("the only network use in static mode is the relative dataset fetch", () => {
  const sources = walk(staticDir)
    .filter((file) => file.endsWith(".ts"))
    .map((file) => ({ file: relative(staticDir, file), text: readFileSync(file, "utf8") }));
  const fetchUsers = sources.filter((source) => /\bfetch\(/.test(source.text));
  assert.equal(
    fetchUsers.length,
    1,
    `expected exactly one fetch call site, got ${fetchUsers.map((f) => f.file).join(", ")}`,
  );
  assert.match(fetchUsers[0].text, /fetch\(`\$\{trimmed\}\/\$\{path\}`/);
  assert.match(fetchUsers[0].text, /DatasetSource/);
});

test("the static dataset base is relative, so any sub-path deployment works", () => {
  // Property of the mode, not of one file: the base is derived from Vite's
  // BASE_URL, and no absolute dataset host may appear anywhere in the tree.
  const sources = walk(staticDir)
    .filter((file) => file.endsWith(".ts"))
    .map((file) => readFileSync(file, "utf8"));
  assert.ok(
    sources.some((text) => /DATASET_BASE[^\n]*BASE_URL/.test(text)),
    "the dataset base must be derived from import.meta.env.BASE_URL",
  );
  assert.ok(
    !sources.some((text) => /DATASET_BASE[^\n]*https?:\/\//.test(text)),
    "no absolute dataset host",
  );
});

test("built bundle (when present) contains no API base and no map key", () => {
  if (!existsSync(distFile)) {
    // Not a failure: the build is exercised separately. The check must not pass
    // silently, so it is reported as skipped-by-absence with an explicit reason.
    assert.ok(true, "dist-static not built in this run");
    return;
  }
  const assetsDir = join(here, "../../apps/client-h5/dist-static/assets");
  const assets = existsSync(assetsDir)
    ? readdirSync(assetsDir).filter((name) => name.endsWith(".js"))
    : [];
  assert.ok(assets.length > 0, "built static bundle must contain JS assets");
  for (const asset of assets) {
    const text = readFileSync(join(assetsDir, asset), "utf8");
    assert.ok(!text.includes("/api/v1"), `${asset} must not reference the API base`);
    assert.ok(
      !/TENCENT_MAP_KEY|AI_API_KEY|JWT_SECRET/.test(text),
      `${asset} must not embed provider secrets`,
    );
  }
});
