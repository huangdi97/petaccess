#!/usr/bin/env node
/**
 * Geometry/text contract baseline plus structured accessibility checks.
 *
 * Honest scope: this is NOT a pixel screenshot diff and NOT a full axe audit.
 * It pins the count, size and (where stable) the wording of key surfaces across
 * desktop/mobile, so a layout regression fails a deterministic assertion instead
 * of relying on somebody noticing a changed screenshot. The a11y pass checks
 * structural properties that a browser can answer without third-party engines.
 *
 * Usage:
 *   node tools/static-web/visual-contract.mjs --update [--serve]
 *   node tools/static-web/visual-contract.mjs [--url http://127.0.0.1:4180] [--serve]
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const BASELINE = join(REPO, "tools/static-web/visual-contract.json");
const DIST = join(REPO, "apps/client-h5/dist-static");
const arg = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : process.argv[index + 1];
};
const base = arg("url", "http://127.0.0.1:4180").replace(/\/$/, "");
const update = process.argv.includes("--update");
const serve = process.argv.includes("--serve");
const mobile = { width: 390, height: 844 };
const desktop = { width: 1440, height: 900 };

const CASES = [
  {
    label: "desktop-home",
    viewport: desktop,
    hash: "#/",
    selectors: [
      ".pa-static-side-nav",
      ".pa-static-header-meta",
      ".results-head",
      ".pa-static-footer",
    ],
    textSafe: [".pa-static-header-meta"],
  },
  {
    label: "desktop-map",
    viewport: desktop,
    hash: "#/map",
    selectors: [".map-panel", ".map-status-legend", ".legend-chip", ".legend-help"],
    textSafe: [".legend-help"],
  },
  {
    label: "desktop-data",
    viewport: desktop,
    hash: "#/data",
    selectors: [".pa-page-head", ".pa-meta", ".pa-block", ".pa-line"],
    textSafe: [],
  },
  {
    label: "mobile-contribute",
    viewport: mobile,
    hash: "#/contribute",
    selectors: [".pa-intro", ".pa-step-progress", ".pa-intent-list", ".pa-intent"],
    textSafe: [".pa-step-progress"],
  },
  {
    label: "mobile-place",
    viewport: mobile,
    hash: "#/place/11111111-1111-4111-8111-111111111111",
    selectors: ["#q-verdict", ".pa-answer", ".pa-lead", ".pa-controls", ".pa-scope"],
    textSafe: [],
  },
];

let server = null;
if (serve) {
  server = spawn(process.execPath, [join(REPO, "tools/static-web/serve.mjs"), DIST], {
    stdio: "ignore",
  });
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const response = await fetch(`${base}/static.html`);
      if (response.ok) break;
    } catch {
      await new Promise((done) => setTimeout(done, 200));
    }
  }
}

const { chromium } = await import("playwright");
const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const results = [];
const a11yIssues = [];

for (const item of CASES) {
  const context = await browser.newContext({ viewport: item.viewport, locale: "zh-CN" });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(String(error)));
  await page.goto(`${base}/static.html${item.hash}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  const geometry = await page.evaluate(
    ({ selectors, textSafe }) =>
      selectors.map((selector) => {
        const elements = [...document.querySelectorAll(selector)];
        const box = elements[0]?.getBoundingClientRect();
        return {
          selector,
          count: elements.length,
          width: box ? Math.round(box.width) : 0,
          height: box ? Math.round(box.height) : 0,
          text: textSafe.includes(selector)
            ? (elements[0]?.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 90)
            : null,
        };
      }),
    { selectors: item.selectors, textSafe: item.textSafe },
  );
  const a11y = await page.evaluate(() => {
    const issues = [];
    for (const element of document.querySelectorAll("button, a")) {
      const name = (
        element.getAttribute("aria-label") ||
        element.textContent ||
        element.getAttribute("title") ||
        ""
      ).trim();
      if (!name) issues.push(`${element.tagName.toLowerCase()} has no accessible name`);
    }
    for (const image of document.querySelectorAll("img"))
      if (!image.hasAttribute("alt")) issues.push("img without alt");
    for (const select of document.querySelectorAll("select"))
      if (
        !select.closest("label") &&
        !select.getAttribute("aria-label") &&
        !select.getAttribute("aria-labelledby")
      )
        issues.push("select without a label");
    for (const pressed of document.querySelectorAll("[aria-pressed]"))
      if (!["true", "false"].includes(pressed.getAttribute("aria-pressed")))
        issues.push("invalid aria-pressed");
    return {
      issues: [...new Set(issues)].slice(0, 10),
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
  results.push({ label: item.label, pageErrors, geometry, a11y });
  for (const issue of a11y.issues) a11yIssues.push(`${item.label}: ${issue}`);
  if (a11y.overflow > 1) a11yIssues.push(`${item.label}: horizontal overflow ${a11y.overflow}px`);
  for (const error of pageErrors) a11yIssues.push(`${item.label}: pageerror ${error}`);
  await context.close();
}
await browser.close();
if (server) server.kill();

const contract = { cases: results.map(({ label, geometry }) => ({ label, geometry })) };
if (update) {
  writeFileSync(BASELINE, JSON.stringify(contract, null, 2) + "\n", "utf8");
  console.log(`baseline written: ${contract.cases.length} cases -> ${BASELINE}`);
} else if (!existsSync(BASELINE)) {
  console.error("FAIL: no baseline; run with --update first");
  process.exit(1);
}

const expected = update ? contract : JSON.parse(readFileSync(BASELINE, "utf8"));
const diffs = [];
for (const current of contract.cases) {
  const prior = expected.cases.find((item) => item.label === current.label);
  if (!prior) {
    diffs.push(`${current.label}: missing from baseline`);
    continue;
  }
  for (const now of current.geometry) {
    const before = prior.geometry.find((item) => item.selector === now.selector);
    if (!before) {
      diffs.push(`${current.label} ${now.selector}: not in baseline`);
      continue;
    }
    if (before.count !== now.count)
      diffs.push(`${current.label} ${now.selector}: count ${before.count} -> ${now.count}`);
    if (Math.abs(before.width - now.width) > 1 || Math.abs(before.height - now.height) > 1)
      diffs.push(
        `${current.label} ${now.selector}: size ${before.width}x${before.height} -> ${now.width}x${now.height}`,
      );
    if (before.text !== null && before.text !== now.text)
      diffs.push(`${current.label} ${now.selector}: text changed`);
  }
}

const summary = {
  generated_at: new Date().toISOString(),
  base,
  update,
  cases: contract.cases.length,
  geometry_diffs: diffs,
  a11y_issues: a11yIssues,
};
console.log(JSON.stringify(summary, null, 2));
process.exit(diffs.length === 0 && a11yIssues.length === 0 ? 0 : 1);
