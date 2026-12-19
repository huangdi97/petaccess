/**
 * The whole app boots from data that ships inside the code package.
 * There is no wx.request, no login, no backend of any kind.
 */
const core = require("./shared/core.js");
const dataset = require("./data/dataset.js");

App({
  globalData: { booted: false, error: null },

  onLaunch() {
    this.globalData.ready = core
      .boot(dataset)
      .then(() => {
        this.globalData.booted = true;
        this.globalData.error = core.getState().error;
      })
      .catch((error) => {
        this.globalData.error = String(error);
        console.error("[PetAccess] boot failed", error);
      });
  },
});
