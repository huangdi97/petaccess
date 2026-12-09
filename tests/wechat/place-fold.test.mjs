/**
 * Mini Program place page: the provenance of every evidence image is one tap
 * away, not three stacked lines under each thumbnail. WXML rendering cannot be
 * executed here (no DevTools), so this checks the markup contract instead: the
 * toggle exists, it is bound to a handler, and the provenance lines come after
 * the conditional opens rather than sitting beside it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const REPO = join(here, "../..");
const PAGE = join(REPO, "apps/client-wechat/src/pages/place");

/** The page is assembled from partials, so read the assembly, not just the shell. */
const wxml = [
  readFileSync(join(PAGE, "index.wxml"), "utf8"),
  ...["answer", "reality", "rules", "facilities", "sources"].map((name) =>
    readFileSync(join(PAGE, "partials", `${name}.wxml`), "utf8"),
  ),
].join("\n");
const js = readFileSync(join(PAGE, "index.js"), "utf8");
const wxss = readFileSync(join(PAGE, "index.wxss"), "utf8");

const TOGGLE = 'class="pa-fold-toggle"';
const CONDITIONAL = 'wx:if="{{evidenceOpen[evidence.id]}}"';

/** Markup from each toggle up to the next one: one evidence item's tail. */
function sections() {
  const parts = wxml.split(TOGGLE).slice(1);
  return parts.map((part) => TOGGLE + part);
}

test("each evidence image offers a provenance toggle", () => {
  // Only evidence toggles carry a media id; the sources fold has its own switch.
  const toggles = (wxml.match(/class="pa-fold-toggle"[^>]*data-id="\{\{evidence\.id\}\}"/g) || [])
    .length;
  const evidenceLoops = wxml.split('wx:for="{{item.evidence}}"').length - 1;
  assert.ok(
    evidenceLoops >= 2,
    `expected evidence in rules and observations, saw ${evidenceLoops}`,
  );
  assert.equal(toggles, evidenceLoops, "one toggle per evidence loop");
});

test("the toggle is wired to a handler that flips per-image state", () => {
  assert.match(wxml, /bindtap="toggleEvidence"/);
  assert.match(wxml, /data-id="\{\{evidence\.id\}\}"/);
  assert.match(wxml, /\{\{evidenceOpen\[evidence\.id\] \? "收起来源与核验" : "来源与核验"\}\}/);
  assert.match(js, /evidenceOpen: \{\}/);
  assert.match(js, /toggleEvidence\(event\) \{/);
  assert.match(js, /\[`evidenceOpen\.\$\{id\}`\]: !this\.data\.evidenceOpen\[id\]/);
});

test("credit, capture time and source link come after the conditional opens", () => {
  const sectionsWithProvenance = sections().filter((section) =>
    /图片：|拍摄于|复制来源链接/.test(section),
  );
  assert.ok(sectionsWithProvenance.length >= 2, "expected provenance in two evidence blocks");
  for (const section of sectionsWithProvenance) {
    const opens = section.indexOf(CONDITIONAL);
    assert.ok(opens > 0, "provenance must sit inside a conditional block");
    for (const phrase of ["图片：", "拍摄于", "复制来源链接"]) {
      const at = section.indexOf(phrase);
      if (at < 0) continue;
      assert.ok(at > opens, `${phrase} must come after the conditional opens`);
    }
  }
});

test("the badge stays visible and the rights slug no longer leaks into the caption", () => {
  assert.match(wxml, /证据 · 已审核(?! ·)/);
  assert.ok(
    !wxml.includes("证据 · 已审核 · {{evidence.rights}}"),
    "rights slug moved into the fold",
  );
});

test("the toggle is styled as a target, not a word", () => {
  const rule = wxss.slice(wxss.indexOf(".pa-fold-toggle"));
  assert.match(rule, /min-height:\s*40px/);
  assert.match(rule, /padding:/);
});
