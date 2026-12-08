/**
 * Delivery wrapper: it must refuse to run before it can mislead anyone.
 * These cases never touch the network — they prove the guard rails, not the upload.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const REPO = join(here, "../..");
const SCRIPT = join(REPO, "tools/wechat/deliver.mjs");

function run(args, env) {
  const base = { ...process.env };
  delete base.WX_APPID;
  delete base.WX_PRIVATE_KEY;
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    env: { ...base, ...env },
    encoding: "utf8",
  });
}

test("no command prints the two modes and exits non-zero", () => {
  const result = run([], {});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /preview/);
  assert.match(result.stderr, /upload/);
});

test("an unknown command is rejected", () => {
  const result = run(["deploy"], {});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /preview\|upload/);
});

test("touristappid is refused with the reason", () => {
  const result = run(["preview"], { WX_APPID: "touristappid" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /touristappid/);
  assert.match(result.stderr, /体验版/);
});

test("a missing key names where to get one", () => {
  const result = run(["preview"], { WX_APPID: "wx1234567890abcdef" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /WX_PRIVATE_KEY/);
  assert.match(result.stderr, /小程序代码上传/);
});

test("a key path that does not exist fails before any network call", () => {
  const result = run(["preview"], {
    WX_APPID: "wx1234567890abcdef",
    WX_PRIVATE_KEY: join(REPO, "no-such-key-file.key"),
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /找不到密钥文件/);
});
