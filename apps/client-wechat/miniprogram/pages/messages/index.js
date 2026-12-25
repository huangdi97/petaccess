const core = require("../../shared/core.js");

Page({
  data: {
    banner: null,
    drafts: 0,
    observations: 0,
    watches: [],
  },

  async onShow() {
    await getApp().globalData.ready;
    const state = core.getState();
    this.setData({
      banner: state.banner,
      drafts: state.drafts.length,
      observations: state.observations.length,
      watches: (state.watches ?? []).map((watch) => ({
        id: watch.place_id,
        label: state.placeNames[watch.place_id] || "已关注场所",
      })),
    });
  },

  goRecords() {
    wx.switchTab({ url: "/pages/records/index" });
  },

  openPlace(event) {
    wx.navigateTo({ url: `/pages/place/index?place_id=${event.currentTarget.dataset.id}` });
  },

  goBack() {
    const stack = getCurrentPages();
    if (stack.length > 1) {
      wx.navigateBack();
      return;
    }
    wx.switchTab({ url: "/pages/mine/index" });
  },
});
