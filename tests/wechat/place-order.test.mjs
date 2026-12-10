/**
 * Mini Program place page order: field facts before rules, exactly like the web.
 * WXML has no component imports, so the page is assembled from partials with
 * <include> and this test pins the assembly order instead of trusting review.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const REPO = join(here, "../..");
const PAGE = join(REPO, "apps/client-wechat/src/pages/place");

const page = readFileSync(join(PAGE, "index.wxml"), "utf8");
const partial = (name) => readFileSync(join(PAGE, "partials", `${name}.wxml`), "utf8");

test("the page assembles itself from partials", () => {
  for (const name of ["answer", "reality", "rules", "operator", "facilities", "sources"]) {
    assert.ok(existsSync(join(PAGE, "partials", `${name}.wxml`)), `${name}.wxml must exist`);
    assert.ok(
      page.includes(`<include src="./partials/${name}.wxml" />`),
      `page must include ${name}`,
    );
  }
});

test("field facts come before the rules", () => {
  const indexOf = (name) => page.indexOf(`partials/${name}.wxml`);
  assert.ok(indexOf("answer") < indexOf("reality"), "answer first");
  assert.ok(indexOf("reality") < indexOf("rules"), "reality before rules");
  assert.ok(indexOf("rules") < indexOf("operator"), "rules before the operator statement");
  assert.ok(indexOf("operator") < indexOf("facilities"), "operator before conditions");
  assert.ok(indexOf("facilities") < indexOf("sources"), "conditions before sources");
});

test("each partial still carries its heading and content", () => {
  assert.match(partial("answer"), /能不能进/);
  assert.match(partial("answer"), /未知不等于允许/);
  assert.match(partial("reality"), /有人亲眼见过吗/);
  assert.match(partial("reality"), /没有记录不等于没有动物出现/);
  assert.match(partial("rules"), /怎么规定的/);
  assert.match(partial("rules"), /对这条提出异议/);
  assert.match(partial("operator"), /管理方怎么说/);
  assert.match(partial("operator"), /认领被支持后的说明/);
  assert.match(partial("sources"), /依据从哪来/);
});

test("no section is duplicated between the page and the partials", () => {
  for (const heading of [
    "能不能进",
    "怎么规定的",
    "有人亲眼见过吗",
    "管理方怎么说",
    "依据从哪来",
  ]) {
    assert.ok(!page.includes(heading), `${heading} must live in a partial, not the page`);
  }
});

test("the bundle carries the operator statement and the core maps it", () => {
  const core = readFileSync(join(REPO, "apps/client-wechat/src/core/runtime.ts"), "utf8");
  const build = readFileSync(join(REPO, "tools/wechat/build.mjs"), "utf8");
  const page = readFileSync(join(PAGE, "index.js"), "utf8");
  assert.ok(
    build.includes('operator_statements: read("operator-statements")'),
    "bundle must ship them",
  );
  assert.ok(
    core.includes("operatorStatements: (city.operator_statements ?? [])"),
    "core must map them",
  );
  assert.ok(page.includes("bundle.operatorStatements"), "the page reads the mapped field");
});

test("the anchor strip points at real section ids", () => {
  const js = readFileSync(join(PAGE, "index.js"), "utf8");
  assert.match(page, /scroll-view[^>]*class="pa-anchor-nav"/);
  assert.match(page, /bindtap="onAnchorTap"/);
  assert.match(js, /onAnchorTap\(event\)/);
  const targets = [...js.matchAll(/id: "(q-[a-z]+)"/g)].map((match) => match[1]);
  assert.ok(targets.length >= 5, "expected the six anchors");
  for (const target of targets) {
    const id = target.replace("q-", "");
    const source =
      id === "answer" ||
      id === "reality" ||
      id === "rules" ||
      id === "facilities" ||
      id === "sources"
        ? partial(id)
        : readFileSync(join(PAGE, "partials", "operator.wxml"), "utf8");
    assert.ok(source.includes(`id="${target}"`), `${target} must exist in the markup`);
  }
});

test("every operator statement is rendered, not just the first", () => {
  const web = readFileSync(
    join(REPO, "apps/client-h5/src/static/components/PlaceDetailsSections.vue"),
    "utf8",
  );
  const wx = readFileSync(join(PAGE, "partials/operator.wxml"), "utf8");
  assert.match(web, /v-for="statement in bundle\.operatorStatements"/);
  assert.match(wx, /wx:for="\{\{operator\}\}"/);
});

test("the sources fold opens when jumped to", () => {
  const js = readFileSync(join(PAGE, "index.js"), "utf8");
  const sources = partial("sources");
  assert.match(sources, /wx:if="\{\{sourcesOpen\}\}"/, "sources must start folded");
  assert.match(sources, /bindtap="toggleSources"/);
  assert.match(js, /toggleSources\(\)/);
  assert.match(js, /target === "q-sources" && !this\.data\.sourcesOpen/);
});

test("the claim entry lives where the other actions are", () => {
  const actionsIndex = page.indexOf('class="pa-button-plain" bindtap="goRecords"');
  const claimIndex = page.indexOf('bindtap="fileClaim"');
  assert.ok(actionsIndex > 0 && claimIndex > actionsIndex, "claim after the record action");
  assert.ok(
    page.indexOf("fileClaim") > page.indexOf('open-type="share"'),
    "claim sits with share, not with the title",
  );
});

test("the contribution wizard carries both a record and a draft", () => {
  const wxml = readFileSync(join(REPO, "apps/client-wechat/src/pages/records/index.wxml"), "utf8");
  const js = readFileSync(join(REPO, "apps/client-wechat/src/pages/records/index.js"), "utf8");
  assert.match(wxml, /data-mode="observe"/);
  assert.match(wxml, /data-mode="draft"/);
  assert.match(wxml, /range="\{\{draftKinds\}\}"/, "drafts get their own picker in step one");
  assert.match(js, /mode === "draft"/, "step four branches on the mode");
  assert.ok(js.includes("core.addDraft("), "drafts are saved through the core");
  assert.ok(!wxml.includes('bindtap="addDraft"'), "the old draft form is gone");
});
