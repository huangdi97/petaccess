/**
 * Prototype 08 "关键状态页 / 状态设计" — mini-program offline state.
 *
 * The data ships inside the code package and the app never calls wx.request.
 * Network state is therefore an honest page-state signal only: it never
 * switches data sources, never invents a cache age, and never turns an
 * unknown network type into a confident offline claim.
 */

const OFFLINE_NETWORK_TYPE = "none";

function isOffline(networkType) {
  return networkType === OFFLINE_NETWORK_TYPE;
}

function offlineMessage(info) {
  const version = info && info.version;
  const publishedAt = info && info.publishedAt;
  const tail =
    version && publishedAt ? `（${version}，发布于 ${String(publishedAt).slice(0, 10)}）` : "";
  return `当前处于离线状态 · 显示已下载的数据快照${tail}`;
}

/**
 * Subscribe to the real network state; returns an unsubscribe function.
 * Missing wx APIs (older base library or a Node test harness) degrade to
 * "no claim" rather than a fabricated offline/online value.
 */
function watchNetwork(onChange) {
  const api = globalThis.wx;
  if (!api) return () => {};
  if (typeof api.getNetworkType === "function") {
    api.getNetworkType({
      success: (res) => onChange(isOffline(res && res.networkType)),
      fail: () => {},
    });
  }
  if (typeof api.onNetworkStatusChange !== "function") return () => {};
  const handler = (res) => onChange(isOffline(res && res.networkType));
  api.onNetworkStatusChange(handler);
  if (typeof api.offNetworkStatusChange !== "function") return () => {};
  return () => api.offNetworkStatusChange(handler);
}

/**
 * Attach the shared offline state to a page. Every page uses the same wording
 * and the same dismiss behaviour, so the state vocabulary stays in one place.
 */
function bindNetwork(page, info) {
  unbindNetwork(page);
  // A getter keeps the snapshot wording accurate even when the page shows
  // before boot() has finished reading the manifest.
  const read = typeof info === "function" ? info : () => info;
  page._paStopNetwork = watchNetwork((offline) => {
    page.setData({
      offline,
      offlineText: offlineMessage(read()),
      offlineDismissed: offline ? page.data.offlineDismissed : false,
    });
  });
}

function unbindNetwork(page) {
  if (page._paStopNetwork) {
    page._paStopNetwork();
    page._paStopNetwork = null;
  }
}

/** "查看暂存结果": dismiss the banner and bring the local snapshot into view. */
function showCached(page) {
  page.setData({ offlineDismissed: true });
  const api = globalThis.wx;
  if (api && typeof api.pageScrollTo === "function") {
    api.pageScrollTo({ selector: ".pa-result-anchor", duration: 200 });
  }
}

module.exports = {
  isOffline,
  offlineMessage,
  watchNetwork,
  bindNetwork,
  unbindNetwork,
  showCached,
};
