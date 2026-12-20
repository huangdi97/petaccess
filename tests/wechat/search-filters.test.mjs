/**
 * Mini Program search filters: an area picker that goes through the core, and a
 * verdict filter that must stay inert without an animal context. WXML rendering
 * cannot run here, so this pins the contract between page, core and markup.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const REPO = join(here, "../..");
const PAGE = join(REPO, "apps/client-wechat/src/pages/discovery");
const CORE = join(REPO, "apps/client-wechat/src/core/state.ts");

const wxml = readFileSync(join(PAGE, "index.wxml"), "utf8");
const js = readFileSync(join(PAGE, "index.js"), "utf8");
const core = readFileSync(CORE, "utf8");

test("the area chip is gone from discovery and the map; the core still supports it", () => {
  assert.doesNotMatch(wxml, /range="\{\{areas\}\}"/);
  const mapWxml = readFileSync(join(REPO, "apps/client-wechat/src/pages/map/index.wxml"), "utf8");
  assert.doesNotMatch(mapWxml, /range="\{\{areas\}\}"/);
  assert.match(js, /core\.setSearchArea\(/, "the core API stays available");
});

test("the verdict filter offers all outcomes and is inert without a context", () => {
  assert.match(wxml, /wx:for="\{\{conclusionLabels\}\}"/);
  for (const [code, label] of [
    ["all", "全部"],
    ["allowed", "允许进入"],
    ["conditional", "有条件进入"],
    ["prohibited", "限制进入"],
    ["unknown", "资料不足"],
    ["conflict", "规则冲突"],
  ]) {
    assert.ok(js.includes(`${code}: "${label}"`), `${code} must be labelled in Chinese`);
  }
  assert.match(js, /if \(!this\.data\.canFilter && CONCLUSIONS\[index\] !== "all"\) return;/);
  assert.match(wxml, /选择需求后可按准入结论筛选。/);
});

test("filtering happens on loaded rows, not with a second query", () => {
  assert.match(js, /applyFilter\(\)/);
  assert.ok(/this\.data\.all\.filter/.test(js), "verdict filter must run over the loaded rows");
});

test("the core carries the area through the query and evaluates zone verdicts", () => {
  assert.match(core, /administrativeAreaId: state\.searchAreaId/);
  assert.match(core, /export async function setSearchArea/);
  assert.match(core, /zoneAnswers\(/);
  assert.match(core, /placeAreas: \{ id: string; name: string; count: number \}\[\]/);
});

test("each animal query is evaluated by the engine", () => {
  assert.match(core, /if \(state\.queryRole === "browse_public_facts"\) return null;/);
  assert.match(core, /const result = evaluate\(/);
});

test("the role is a choice on both pages, not a toggle", () => {
  for (const page of ["place", "mine"]) {
    const wxml = readFileSync(
      join(REPO, `apps/client-wechat/src/pages/${page}/index.wxml`),
      "utf8",
    );
    const js = readFileSync(join(REPO, `apps/client-wechat/src/pages/${page}/index.js`), "utf8");
    assert.match(wxml, /range="\{\{roleLabels\}\}"/, `${page} must offer a role picker`);
    assert.ok(!wxml.includes('bindtap="toggleRole"'), `${page} must not toggle the role`);
    assert.match(js, /onRoleChange\(event\)/, `${page} must handle the picker`);
    for (const label of ["只浏览公共事实", "按我的宠物判断", "按我的共处偏好"]) {
      assert.ok(js.includes(label), `${page} must label ${label}`);
    }
  }
});
