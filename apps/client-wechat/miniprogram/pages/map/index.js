const core = require("../../shared/core.js");

Page({
  data: { groups: [], banner: null, city: "", active: null },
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
    const active =
      groups.find((group) => group.name === this.data.active?.name) || groups[0] || null;
    this.setData({
      groups,
      active,
      banner: state.banner,
      city: state.cities.find((item) => item.city_id === state.cityId)?.display_name || "",
      total: all.length,
    });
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
