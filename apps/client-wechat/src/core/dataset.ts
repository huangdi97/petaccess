/**
 * Dataset loading for the static / local-first WeChat Mini Program.
 *
 * The bundle is generated into miniprogram/data/ by tools/wechat/build.mjs and
 * required synchronously at boot. There is no fetch, no wx.request, no network
 * path of any kind: if a place is not in the bundled dataset it does not exist
 * for this client, and the UI must say so instead of pretending otherwise.
 */
import {
  bundledDatasetSource,
  type CityDataset,
  type DatasetSource,
  type PublicManifest,
} from "@petaccess/static-data";

export interface BundledDataset {
  manifest: PublicManifest;
  cities: Record<string, CityDataset>;
}

/** Must be visible on every screen while the fixture bundle is shipped. */
export const FIXTURE_BANNER =
  "开发测试夹具数据（fictional fixture）· 不代表任何真实场所";

export function datasetWarnings(manifest: PublicManifest): string[] {
  if (manifest.publication_status === "reviewed") return [];
  const reason =
    manifest.publication_status === "development_fixture"
      ? "当前数据集为开发测试夹具（fictional fixture），不代表任何真实场所。"
      : `当前数据集未通过审核发布（publication_status=${manifest.publication_status}），不代表任何真实场所。`;
  return [reason];
}

export function createDatasetSource(dataset: BundledDataset): DatasetSource {
  return bundledDatasetSource(dataset);
}
