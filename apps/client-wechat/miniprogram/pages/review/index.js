const core = require("../../shared/core.js");

/**
 * 模拟审核台 — 仅用于演示：访客与“审核员”共用这台设备上的一份数据，
 * 没有真实的身份或权限边界。审核不会改动任何公共数据。
 */
Page({
  data: {
    banner: null,
    drafts: 0,
    observations: 0,
  },

  async onShow() {
    await getApp().globalData.ready;
    const state = core.getState();
    this.setData({
      banner: state.banner,
      drafts: state.drafts.length,
      observations: state.observations.length,
    });
  },

  goRecords() {
    wx.switchTab({ url: "/pages/records/index" });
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
