/**
 * 分类占位图：没有实拍照片时用，并且**绝不冒充实景**（每张都带「示意图」角标）。
 *
 * 换图不用改代码：把文件放进
 *   apps/client-h5/public-static/media/placeholders/<类别>.jpg
 * 构建时 tools/static-web/placeholders-manifest.mjs 会扫描该目录，生成
 * placeholders.generated.ts（类别 → 文件名）。因此运行时零请求、零 404。
 *
 * 目录里自带的 park.svg / restaurant.svg / mall.svg / transit.svg 只是占位底图，
 * 随时可以删掉换成自己的照片。
 */
import { PLACEHOLDER_FILES } from "./placeholders.generated";

const ALIAS: Record<string, string> = {
  cafe: "restaurant",
  coffee: "restaurant",
  dining: "restaurant",
  metro: "transit",
  bus: "transit",
  station: "transit",
};

export const PLACEHOLDER_LABEL = "示意图";

function assetUrl(path: string): string {
  return new URL(`${import.meta.env.BASE_URL}${path}`, window.location.href).href;
}

/** 该类别对应的占位图 URL；没有则退回 park，再没有则为 null（交给图标块）。 */
export function placeholderUrlFor(category: string | null | undefined): string | null {
  const raw = (category ?? "").toLowerCase().trim();
  const key = ALIAS[raw] ?? raw;
  const file = PLACEHOLDER_FILES[key] ?? PLACEHOLDER_FILES.park;
  return file ? assetUrl(`media/placeholders/${file}`) : null;
}
