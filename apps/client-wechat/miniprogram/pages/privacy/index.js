const core = require("../../shared/core.js");

Page({
  data: { version: null, storageKind: "" },
  async onShow() {
    await getApp().globalData.ready;
    const state = core.getState();
    this.setData({ version: core.datasetInfo().version, storageKind: state.storageKind });
  },
});
