/**
 * Getting back out. WeChat gives pushed pages a native arrow, but a page opened
 * from a share card, a scan or a card message is the root of the stack: there is
 * nowhere to go back to, so every such page needs its own way out.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const REPO = join(here, "../..");
const read = (page, ext) =>
  readFileSync(join(REPO, `apps/client-wechat/src/pages/${page}/index.${ext}`), "utf8");

test("the place page can leave even when it is the entry point", () => {
  const js = read("place", "js");
  const wxml = read("place", "wxml");
  assert.match(js, /goList\(\)/);
  assert.match(js, /getCurrentPages\(\)/, "must know whether anything is behind it");
  assert.match(js, /wx\.navigateBack\(\)/);
  // 搜索 is a regular page again (探索 carries the search box), so it navigates.
  assert.match(
    js,
    /wx\.navigateTo\(\{ url: "\/pages\/spaces\/index" \}\)/,
    "fall back to the search page",
  );
  assert.match(wxml, /bindtap="goList"/);
  assert.match(wxml, /返回场所列表/);
});

for (const page of ["dispute", "claim"]) {
  test(`${page} offers a visible way back`, () => {
    const js = read(page, "js");
    const wxml = read(page, "wxml");
    assert.match(js, /goBack\(\)/);
    assert.match(js, /getCurrentPages\(\)/);
    assert.match(wxml, /bindtap="goBack"/);
  });
}

test("no page relies on the native arrow alone", () => {
  for (const page of ["place", "dispute", "claim"]) {
    const wxml = read(page, "wxml");
    assert.ok(/bindtap="goBack"|bindtap="goList"/.test(wxml), `${page} needs an in-page exit`);
  }
});
