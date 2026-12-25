const core = require("../../shared/core.js");
const net = require("../../network.js");

const CATS = [
  { key: "all", label: "全部" },
  { key: "restaurant", label: "餐饮" },
  { key: "mall", label: "商场" },
  { key: "park", label: "公园" },
  { key: "transit", label: "公共交通" },
];

Page({
  data: {
    places: [],
    all: [],
    cat: "all",
    cats: CATS,
    cityName: "",
    banner: null,
    ready: false,
    version: null,
    offline: false,
    offlineText: "",
    offlineDismissed: false,
    skeletonCards: [1, 2, 3],
  },

  async onShow() {
    await getApp().globalData.ready;
    net.bindNetwork(this, () => core.datasetInfo());
    const state = core.getState();
    const rows = await core.discoveryRows(true);
    const city = state.cities.find((entry) => entry.city_id === state.cityId);
    this.setData({
      cityName: city ? city.display_name : "未选择",
      banner: state.banner,
      ready: state.ready,
      version: core.datasetInfo().version,
      all: rows,
      places: rows.filter((row) => this.data.cat === "all" || row.categoryKey === this.data.cat),
    });
  },

  onHide() {
    net.unbindNetwork(this);
  },

  onUnload() {
    net.unbindNetwork(this);
  },

  showCached() {
    net.showCached(this);
  },

  pickCat(event) {
    const cat = event.currentTarget.dataset.key || "all";
    this.setData({
      cat,
      places: (this.data.all || []).filter((row) => cat === "all" || row.categoryKey === cat),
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
