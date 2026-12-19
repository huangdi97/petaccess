const core = require("../../shared/core.js");

Page({
  data: { version: null },
  async onShow() {
    await getApp().globalData.ready;
    this.setData({ version: core.datasetInfo().version });
  },
});
