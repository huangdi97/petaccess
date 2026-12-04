/**
 * Domain parity gate: the TypeScript evaluator must reproduce the Python
 * engine's verdict for every recorded case, field for field.
 *
 * Run: node --experimental-strip-types --test tests/domain-parity/evaluator-parity.test.mjs
 * Re-record expectations: python tests/domain-parity/record_python_expected.py
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { evaluate } from "../../packages/domain-core/src/evaluator.ts";

const here = dirname(fileURLToPath(import.meta.url));
const spec = JSON.parse(readFileSync(join(here, "fixtures/evaluator-cases.json"), "utf8"));
const expected = JSON.parse(readFileSync(join(here, "expected/evaluator-expected.json"), "utf8"));

test("every fixture case has a recorded Python expectation", () => {
  const names = spec.cases.map((c) => c.name);
  assert.equal(new Set(names).size, names.length, "case names must be unique");
  for (const name of names) {
    assert.ok(name in expected.results, `missing recorded expectation for ${name}`);
  }
  assert.equal(expected.case_count, spec.cases.length);
});

for (const testCase of spec.cases) {
  test(`parity: ${testCase.name}`, () => {
    const result = evaluate(testCase.query, testCase.rules ?? [], testCase.exceptions ?? []);
    assert.deepEqual(
      JSON.parse(JSON.stringify(result)),
      expected.results[testCase.name],
      testCase.description ?? testCase.name,
    );
  });
}

test("unknown is never rendered as allowed or prohibited", () => {
  const unknownCases = spec.cases.filter((c) => expected.results[c.name].status === "UNKNOWN");
  assert.ok(unknownCases.length >= 5, "the matrix must actually exercise UNKNOWN");
  for (const c of unknownCases) {
    const result = evaluate(c.query, c.rules ?? [], c.exceptions ?? []);
    assert.equal(result.status, "UNKNOWN");
    assert.notEqual(result.status, "MATCH");
  }
});
