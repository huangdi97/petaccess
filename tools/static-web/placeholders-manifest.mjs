#!/usr/bin/env node
/**
 * 扫描 media/placeholders/ 生成一个 TS 模块：类别 → 实际文件名。
 *
 * 为什么在构建时生成模块，而不是运行时 fetch 清单：
 *   - 静态模式下「唯一的网络请求是数据集读取」是写进测试的硬约束；
 *   - 生成成常量后，占位图零请求、零闪烁、零 404。
 *
 * 用法：node tools/static-web/placeholders-manifest.mjs
 */
import { readdirSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const repo = join(import.meta.dirname, "..", "..");
const dir = join(repo, "apps", "client-h5", "public-static", "media", "placeholders");
const outFile = join(repo, "apps", "client-h5", "src", "static", "placeholders.generated.ts");
const EXT_ORDER = ["jpg", "jpeg", "png", "webp", "svg"];

if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

const files = readdirSync(dir).filter((name) => !name.startsWith("."));
const byBase = new Map();
for (const name of files) {
  const match = /^([a-z0-9_-]+)\.([a-z0-9]+)$/i.exec(name);
  if (!match) continue;
  const [, base, ext] = match;
  const rank = EXT_ORDER.indexOf(ext.toLowerCase());
  if (rank < 0) continue;
  const current = byBase.get(base);
  if (!current || rank < current.rank) byBase.set(base, { file: name, rank });
}

const manifest = Object.fromEntries(
  [...byBase.entries()].map(([base, value]) => [base, value.file]),
);
const body = `// 由 tools/static-web/placeholders-manifest.mjs 生成，请勿手改。
// 在 apps/client-h5/public-static/media/placeholders/ 放图后重新 pnpm build:web:static 即可。
export const PLACEHOLDER_FILES: Record<string, string> = ${JSON.stringify(manifest, null, 2)};
`;
writeFileSync(outFile, body, "utf8");
console.log(
  `placeholders: ${Object.keys(manifest).length} file(s) -> placeholders.generated.ts`,
  manifest,
);
