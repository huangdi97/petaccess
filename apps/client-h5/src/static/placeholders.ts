/**
 * 分类占位图：没有实拍照片时用，并且**绝不冒充实景**（每张都带「示意图」角标）。
 *
 * 换图不用改代码：把文件放进
 *   apps/client-h5/public-static/media/placeholders/<类别>.jpg
 * 构建后自动生效。查找顺序：该类别 → 退回 park → 都没有则退成图标块，绝不出现裂图。
 *
 * 目录里已有的 park.svg / restaurant.svg / mall.svg / transit.svg 只是仓库自带的
 * 占位底图，随时可以删掉换成你自己的照片。
 */
const ALIAS: Record<string, string> = {
  cafe: "restaurant",
  coffee: "restaurant",
  dining: "restaurant",
  metro: "transit",
  bus: "transit",
  station: "transit",
};

/** 想支持的格式按优先级排列；用户放哪个就用哪个。 */
const EXTENSIONS = ["jpg", "jpeg", "png", "webp", "svg"];

export const PLACEHOLDER_LABEL = "示意图";

function assetUrl(path: string): string {
  return new URL(`${import.meta.env.BASE_URL}${path}`, window.location.href).href;
}

/** 候选地址列表：组件按顺序试，全失败就退回图标块。 */
export function placeholderCandidates(category: string | null | undefined): string[] {
  const raw = (category ?? "").toLowerCase().trim();
  const key = ALIAS[raw] ?? raw;
  const names = [...new Set([key, "park"].filter(Boolean))];
  const out: string[] = [];
  for (const name of names) {
    for (const ext of EXTENSIONS) out.push(assetUrl(`media/placeholders/${name}.${ext}`));
  }
  return out;
}
