const core = require("../../shared/core.js");

Page({
  data: { places: [], cityName: "", banner: null, ready: false, version: null },

  async onShow() {
    await getApp().globalData.ready;
    const state = core.getState();
    const rows = await core.discoveryRows(true);
    const city = state.cities.find((entry) => entry.city_id === state.cityId);
    this.setData({
      cityName: city ? city.display_name : "未选择",
      banner: state.banner,
      ready: state.ready,
      version: core.datasetInfo().version,
      places: rows,
    });
  },

  onShareAppMessage() {
    return { title: "按城市浏览：哪些场所允许带宠物", path: "/pages/spaces/index" };
  },

  onShareTimeline() {
    return { title: "按城市浏览：哪些场所允许带宠物" };
  },

  openPlace(event) {
    wx.navigateTo({ url: `/pages/place/index?place_id=${event.currentTarget.dataset.id}` });
  },
});
