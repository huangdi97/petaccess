import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { outOfChina, wgs84ToGcj02 } from "../../apps/client-wechat/src/core/coords.ts";

const REPO = join(import.meta.dirname, "..", "..");
const read = (path) => readFileSync(join(REPO, path), "utf8");

test("the mini program map converts WGS-84 to GCJ-02 before drawing", () => {
  assert.equal(outOfChina({ lat: 22.54, lng: 114.06 }), false);
  const gcj = wgs84ToGcj02({ lat: 22.524489, lng: 113.987998 });
  assert.notDeepEqual(
    gcj,
    { lat: 22.524489, lng: 113.987998 },
    "inside China the point must shift",
  );
  const metres = Math.hypot((gcj.lat - 22.524489) * 111_000, (gcj.lng - 113.987998) * 102_000);
  assert.ok(metres > 300 && metres < 700, `offset stays in the known band: ${metres}`);
});

test("a fictional city never draws on the real basemap", () => {
  const js = read("apps/client-wechat/src/pages/map/index.js");
  assert.match(js, /state\.cityId === "demo"/, "the demo city is excluded explicitly");
  assert.match(
    js,
    /iconPath: `\/placeholders\/marker-\$\{tone\(row\)\}\.png`/,
    "pins are coloured by verdict",
  );
});

test("the map page uses the built-in map component and opens a place on tap", () => {
  const wxml = read("apps/client-wechat/src/pages/map/index.wxml");
  assert.match(wxml, /<map class="pa-map"/);
  assert.match(wxml, /bindmarkertap="onMarkerTap"/);
  // 地图本身常驻（showMap 看的是整座城市有没有坐标），点位随筛选变化
  assert.match(wxml, /wx:if="\{\{showMap\}\}"/, "the map shows whenever the city has coordinates");
  assert.match(read("apps/client-wechat/src/pages/map/index.js"), /该筛选下没有带坐标的场所/);
  const js = read("apps/client-wechat/src/pages/map/index.js");
  assert.match(js, /onMarkerTap\(event\)/);
  assert.match(js, /wx\.navigateTo\(\{ url: "\/pages\/place\/index\?place_id=" \+ row\.id \}\)/);
});

test("placeholder images ship inside the package and resolve per category", () => {
  for (const name of ["park", "restaurant", "mall", "transit", "marker"]) {
    assert.ok(
      existsSync(join(REPO, "apps/client-wechat/src/assets/placeholders", `${name}.png`)),
      `assets/placeholders/${name}.png must exist`,
    );
  }
  const state = read("apps/client-wechat/src/core/state.ts");
  assert.match(state, /export function placeholderFor/);
  assert.match(state, /placeholder: placeholderFor\(place\.category\)/);
  assert.match(state, /latitude: place\.location \? wgs84ToGcj02\(place\.location\)\.lat : null/);
  const build = read("tools/wechat/build.mjs");
  assert.match(build, /src\/assets\/placeholders/);
});

test("cards fall back to the category placeholder when there is no cover", () => {
  const spaces = read("apps/client-wechat/src/pages/spaces/index.wxml");
  assert.match(spaces, /wx:else class="pa-thumb" src="\{\{item\.placeholder\}\}"/);
  // 地图页也换成两列卡片了
  // 地图页底部换成了横向卡片条
  const mapWxml = read("apps/client-wechat/src/pages/map/index.wxml");
  assert.match(mapWxml, /wx:else class="pa-strip-pic" src="\{\{item\.placeholder\}\}"/);
  // 探索页改成两列卡片后，占位图的 class 跟着变了
  const discovery = read("apps/client-wechat/src/pages/discovery/index.wxml");
  assert.match(discovery, /wx:else class="pa-card-img" src="\{\{item\.placeholder\}\}"/);
  const place = read("apps/client-wechat/src/pages/place/index.wxml");
  assert.match(place, /wx:else class="pa-media-img" src="\{\{placeholder\}\}"/);
  assert.match(place, /示意图 · 暂无实拍头图/);
});

test("location is read once, on tap, and never on page load", () => {
  const js = read("apps/client-wechat/src/pages/discovery/index.js");
  assert.match(js, /toggleNearby\(\)/);
  assert.match(js, /wx\.getLocation\(/);
  const onShow = js.slice(js.indexOf("async onShow()"), js.indexOf("async refresh()"));
  assert.ok(!onShow.includes("getLocation"), "onShow must not read location");
  assert.ok(!js.includes("setStorageSync"), "coordinates are not stored");
  const mapJs = read("apps/client-wechat/src/pages/map/index.js");
  assert.ok(!mapJs.includes("wx.getLocation"), "the map page still never asks for location");
  const app = JSON.parse(read("apps/client-wechat/src/app/app.json"));
  assert.ok(app.permission?.["scope.userLocation"]?.desc, "scope.userLocation is declared");
  assert.ok(app.requiredPrivateInfos?.includes("getLocation"));
});

test("the map legend uses the prototype's five verdicts and the selected sheet leads with verdict and recent reality", () => {
  const wxml = read("apps/client-wechat/src/pages/map/index.wxml");
  for (const label of ["允许进入", "有条件进入", "限制进入", "资料不足", "规则冲突"]) {
    assert.ok(wxml.includes(label), `legend needs ${label}`);
  }
  assert.match(wxml, /pa-pick-verdict/);
  assert.match(wxml, /最近现场/);
  assert.match(wxml, /查看地点详情/);
  const js = read("apps/client-wechat/src/pages/map/index.js");
  assert.match(js, /latestNote:/);
  assert.match(js, /toggleFav\(/);
  assert.match(js, /openChosenReality\(/);
});

test("the contribution flow starts with the prototype's 1/4 discovery choices", () => {
  const wxml = read("apps/client-wechat/src/pages/records/index.wxml");
  const js = read("apps/client-wechat/src/pages/records/index.js");
  assert.match(wxml, /1 \/ 4/);
  assert.match(wxml, /你刚刚发现了什么？/);
  assert.match(wxml, /wx:for="\{\{intents\}\}"/);
  for (const label of [
    "看到动物",
    "工作人员回应",
    "告示与规则变化",
    "亲身经历",
    "核对原告示",
    "与页面不一致",
    "设施与通道",
    "纠正场所信息",
    "新增场所",
    "异议与隐私反馈",
  ]) {
    assert.ok(js.includes(label), `step 1/4 needs ${label}`);
  }
  assert.match(js, /chooseIntent\(/);
  assert.match(js, /beginIntent\(/);
});
