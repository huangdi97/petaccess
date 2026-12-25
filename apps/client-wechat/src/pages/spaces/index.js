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
    text: "",
    count: 0,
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
    const city = state.cities.find((entry) => entry.city_id === state.cityId);
    this.setData({
      cityName: city ? city.display_name : "未选择",
      banner: state.banner,
      ready: state.ready,
      version: core.datasetInfo().version,
    });
    await this.refresh();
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

  /** The search box, the category chips and the loaded city all feed one list. */
  async refresh() {
    const rows = await core.discoveryRows(true);
    const cat = this.data.cat;
    const places = rows.filter((row) => cat === "all" || row.categoryKey === cat);
    this.setData({ all: rows, places, count: places.length });
  },

  onInput(event) {
    this.setData({ text: event.detail.value });
    core.search(event.detail.value).then(() => this.refresh());
  },

  onSearch() {
    core.search(this.data.text).then(() => this.refresh());
  },

  onClear() {
    this.setData({ text: "" });
    core.search("").then(() => this.refresh());
  },

  pickCat(event) {
    const cat = event.currentTarget.dataset.key || "all";
    this.setData({
      cat,
      places: (this.data.all || []).filter((row) => cat === "all" || row.categoryKey === cat),
      count: (this.data.all || []).filter((row) => cat === "all" || row.categoryKey === cat).length,
    });
  },

  onShareAppMessage() {
    return { title: "搜索场所：哪些场所允许带宠物", path: "/pages/spaces/index" };
  },

  onShareTimeline() {
    return { title: "搜索场所：哪些场所允许带宠物" };
  },

  openPlace(event) {
    wx.navigateTo({ url: `/pages/place/index?place_id=${event.currentTarget.dataset.id}` });
  },
});
