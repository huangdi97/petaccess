const core = require("../../shared/core.js");

Page({
  data: { groups: [], banner: null, city: "", active: null, markers: [], mapCenter: null, mapNote: null },
  async onShow() {
    await getApp().globalData.ready;
    const state = core.getState();
    const all = await core.discoveryRows(true);
    const byArea = new Map();
    for (const row of all) {
      if (!byArea.has(row.area)) byArea.set(row.area, []);
      byArea.get(row.area).push(row);
    }
    const groups = [...byArea.entries()].map(([name, places]) => ({ name, places }));
    // 虚构城市不接真实底图：把假场所画到真地图上会误导。
    const fictional = state.cityId === "demo";
    const located = fictional
      ? []
      : all.filter((row) => typeof row.latitude === "number" && typeof row.longitude === "number");
    this.markerRows = located;
    const markers = located.map((row, index) => ({
      id: index + 1,
      latitude: row.latitude,
      longitude: row.longitude,
      title: row.name,
      iconPath: "/placeholders/marker.png",
      width: 26,
      height: 32,
      callout: { content: row.name, display: "BYCLICK", padding: 6, borderRadius: 6, fontSize: 12 },
    }));
    const active =
      groups.find((group) => group.name === this.data.active?.name) || groups[0] || null;
    this.setData({
      groups,
      active,
      banner: state.banner,
      city: state.cities.find((item) => item.city_id === state.cityId)?.display_name || "",
      total: all.length,
      markers,
      mapCenter: markers[0] ? { latitude: markers[0].latitude, longitude: markers[0].longitude } : null,
      mapNote: fictional
        ? "虚构城市不接真实底图，按区域浏览。"
        : markers.length
          ? null
          : "当前城市还没有带坐标的场所，按区域浏览。",
    });
  },
  onMarkerTap(event) {
    const row = this.markerRows?.[event.detail.markerId - 1];
    if (row) wx.navigateTo({ url: "/pages/place/index?place_id=" + row.id });
  },
  selectArea(event) {
    this.setData({ active: this.data.groups[Number(event.currentTarget.dataset.index)] });
  },
  openPlace(event) {
    wx.navigateTo({ url: "/pages/place/index?place_id=" + event.currentTarget.dataset.id });
  },
  switchCity() {
    wx.switchTab({ url: "/pages/discovery/index" });
  },
});
