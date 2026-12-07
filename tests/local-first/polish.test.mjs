import test from "node:test";
import assert from "node:assert/strict";

import { addedContent, polishSummary, tokens } from "../../apps/client-h5/src/static/polish.ts";

test("polishing only normalises spacing and punctuation", () => {
  const result = polishSummary("  早 上 有牵引犬   沿步道行走 ");
  assert.equal(result.text, "早 上 有牵引犬 沿步道行走。");
  assert.deepEqual(result.addedTokens, []);
});

test("Chinese content is compared as bigrams", () => {
  assert.ok(tokens("门口立着牌子").includes("门口"));
});

test("a trailing full stop does not count as new content", () => {
  const result = polishSummary("门口立着禁止入内的牌子");
  assert.equal(result.text, "门口立着禁止入内的牌子。");
  assert.deepEqual(result.addedTokens, []);
});

test("invented content is detected, not tolerated", () => {
  const added = addedContent("有狗在步道上", "有狗在步道上，品种是柯基。");
  assert.ok(added.includes("柯基"));
  const refused = polishSummary("有狗在步道上");
  assert.equal(refused.addedTokens.length, 0);
});

test("an unchanged summary reports no change", () => {
  const result = polishSummary("已经写好的一句话。");
  assert.equal(result.changed, false);
});
