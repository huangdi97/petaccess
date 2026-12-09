const core = require("../../shared/core.js");

/**
 * Map, without a fake map: districts and counts, plus a location request that is
 * used for this screen only. The visitor's position is never stored.
 */
Page({
  data: { groups: [], locating: false, note: "", withCoordinates: 0, total: 0 },

  onShow() {
    this.render();
  },

  render() {
    const places = core.getState().places;
    const byArea = new Map();
    for (const place of places) {
      const key = place.administrative_area_name || "位置未收录";
      byArea.set(key, [...(byArea.get(key) || []), place]);
    }
    this.setData({
      groups: [...byArea.entries()]
        .map(([area, items]) => ({
          area,
          places: items.map((item) => ({
            id: item.place_id,
            name: item.display_name,
            meta: item.administrative_area_name || "",
          })),
        }))
        .sort((a, b) => b.places.length - a.places.length),
      total: places.length,
      withCoordinates: places.filter((item) => item.location).length,
    });
  },

  locate() {
    if (!wx.getLocation) {
      this.setData({ note: "当前基础库不支持定位。" });
      return;
    }
    this.setData({ locating: true });
    wx.getLocation({
      type: "wgs84",
      success: () => {
        this.setData({
          locating: false,
          note: "已取得位置。距离展示需要场所坐标，当前只有部分场所有坐标。",
        });
      },
      fail: () => {
        this.setData({
          locating: false,
          note: "没有拿到位置权限。小程序定位需要后台开通地理位置接口；未开通时仍可按行政区浏览。",
        });
      },
    });
  },

  openPlace(event) {
    wx.navigateTo({ url: "/pages/place/index?place_id=" + event.currentTarget.dataset.id });
  },
});
