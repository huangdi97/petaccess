const core = require("../../shared/core.js");
const net = require("../../network.js");

const CONCLUSION_LABELS = {
  all: "全部",
  allowed: "允许进入",
  conditional: "有条件进入",
  prohibited: "限制进入",
  unknown: "资料不足",
  conflict: "规则冲突",
};
const CONCLUSIONS = Object.keys(CONCLUSION_LABELS);

function distanceText(from, to) {
  if (!from || !to) return null;
  const rad = Math.PI / 180;
  const dLat = (to.lat - from.lat) * rad;
  const dLng = (to.lng - from.lng) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(from.lat * rad) * Math.cos(to.lat * rad) * Math.sin(dLng / 2) ** 2;
  const km = 2 * 6371 * Math.asin(Math.sqrt(a));
  return km < 1 ? Math.round(km * 1000) + " m" : km.toFixed(1) + " km";
}
const STATUSES = {
  allowed: "MATCH",
  conditional: "CONDITIONAL",
  prohibited: "RESTRICTED",
  unknown: "UNKNOWN",
  conflict: "CONFLICT",
};

Page({
  data: {
    text: "",
    cities: [],
    cityIndex: 0,
    places: [],
    all: [],
    areas: [],
    areaIndex: 0,
    conclusion: "all",
    conclusionCodes: CONCLUSIONS,
    cat: "all",
    recent: [],
    records: [],
    sortByDistance: false,
    cats: [
      { key: "all", label: "全部" },
      { key: "restaurant", label: "餐饮" },
      { key: "mall", label: "商场" },
      { key: "park", label: "公园" },
      { key: "transit", label: "公共交通" },
    ],
    conclusionLabels: CONCLUSIONS.map((code) => CONCLUSION_LABELS[code]),
    canFilter: false,
    role: "",
    animals: [],
    actions: core.ACTION_LIST,
    reason: "",
    banner: null,
    ready: false,
    error: null,
    offline: false,
    offlineText: "",
    offlineDismissed: false,
    skeletonCards: [1, 2, 3],
  },

  async onShow() {
    await getApp().globalData.ready;
    net.bindNetwork(this, () => core.datasetInfo());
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

  async refresh() {
    const id = (this.refreshId = (this.refreshId || 0) + 1);
    const state = core.getState();
    const all = await core.discoveryRows();
    if (id !== this.refreshId) return;
    const areas = [{ id: "", name: "全部区域" }, ...state.placeAreas];
    const animals = core.queryAnimals();
    const role = state.queryRole;
    const isAvoid = role === "personal_coexistence_preference";
    const city = state.cities.find((item) => item.city_id === state.cityId);
    this.setData({
      ready: state.ready,
      banner: state.banner,
      error: state.error,
      cities: state.cities.map((item) => item.display_name),
      cityIndex: Math.max(0, state.cities.indexOf(city)),
      cityName: city?.display_name || "选择城市",
      text: state.searchText,
      areas,
      areaIndex: Math.max(
        0,
        areas.findIndex((item) => item.id === state.searchAreaId),
      ),
      role,
      isAvoid,
      canFilter: role !== "browse_public_facts",
      animals,
      animalIndex: core.optionIndex(animals, state.queryAnimal),
      actionIndex: core.optionIndex(core.ACTION_LIST, state.action),
      conclusion: role === this.data.role ? this.data.conclusion : isAvoid ? "prohibited" : "all",
      all,
      cats: this.data.cats.map((item) => ({
        ...item,
        count:
          item.key === "all"
            ? all.length
            : all.filter((row) => row.categoryKey === item.key).length,
      })),
      recent: (state.history ?? [])
        .slice(-5)
        .reverse()
        .filter((entry) => state.placeNames[entry.place_id])
        .map((entry) => ({ id: entry.place_id, label: state.placeNames[entry.place_id] })),
      records: await core.recentRecords(5),
      reason: core.searchReasonText(state.searchReason, state.searchText),
      version: core.datasetInfo().version,
      coverage: city,
    });
    this.applyFilter();
  },

  applyFilter() {
    const status = STATUSES[this.data.conclusion];
    const cat = this.data.cat;
    const rows = this.data.all.filter(
      (place) =>
        (!status || place.answers.some((row) => row.status === status)) &&
        (cat === "all" || place.categoryKey === cat),
    );
    const here = this.here;
    const ordered =
      this.data.sortByDistance && here
        ? [...rows]
            .map((place) => ({
              place,
              away:
                place.latitude != null
                  ? distanceText(here, { lat: place.latitude, lng: place.longitude })
                  : null,
            }))
            .filter((entry) => entry.away !== null)
            .sort((a, b) => {
              const km = (t) => (t.endsWith("km") ? parseFloat(t) : parseInt(t, 10) / 1000);
              return km(a.away) - km(b.away);
            })
            .map((entry) => entry.place)
        : rows;
    const places = ordered.map((place) => {
      const matches = status ? place.answers.filter((row) => row.status === status) : place.answers;
      const first = matches.find((row) => row.status !== "UNKNOWN") || matches[0];
      return {
        ...place,
        fav: core.isFavorite(place.id),
        distanceText:
          here && place.latitude != null
            ? distanceText(here, { lat: place.latitude, lng: place.longitude })
            : null,
        first: first || null,
        additional: matches.find((row) => row.status !== first.status) || null,
      };
    });
    this.setData({ places });
  },

  async chooseMode(event) {
    const role = event.currentTarget.dataset.role;
    await core.setQueryRole(role === this.data.role ? "browse_public_facts" : role);
    await this.refresh();
  },
  onAnimalChange(event) {
    core.setQueryAnimal(this.data.animals[Number(event.detail.value)].value);
    this.refresh();
  },
  onActionChange(event) {
    core.setAction(core.ACTION_LIST[Number(event.detail.value)].value);
    this.refresh();
  },
  onInput(event) {
    this.setData({ text: event.detail.value });
    this.onSearch();
  },
  clearInput() {
    this.setData({ text: "" });
    this.onSearch();
  },
  onSearch() {
    core.search(this.data.text).then(() => this.refresh());
  },
  onAreaChange(event) {
    const area = this.data.areas[Number(event.detail.value)];
    core.setSearchArea(area.id || null).then(() => this.refresh());
  },
  toggleNearby() {
    if (this.data.sortByDistance) {
      this.here = null;
      this.setData({ sortByDistance: false });
      this.applyFilter();
      return;
    }
    // 只在用户主动点击时读一次定位，坐标只留在内存，不写入任何存储。
    wx.getLocation({
      type: "gcj02",
      success: (res) => {
        this.here = { lat: res.latitude, lng: res.longitude };
        this.setData({ sortByDistance: true });
        this.applyFilter();
      },
      fail: () => wx.showToast({ title: "未授权定位，仍按默认顺序", icon: "none" }),
    });
  },
  pickCat(event) {
    this.setData({ cat: event.currentTarget.dataset.key || "all" });
    this.applyFilter();
  },
  async toggleFav(event) {
    const id = event.currentTarget.dataset.id;
    if (!id) return;
    const added = await core.toggleFavorite(id);
    wx.showToast({ title: added ? "已收藏" : "已取消收藏", icon: "none" });
    this.applyFilter();
  },
  onConclusion(event) {
    const index = Number(event.currentTarget.dataset.index);
    if (!this.data.canFilter && CONCLUSIONS[index] !== "all") return;
    this.setData({ conclusion: CONCLUSIONS[index] });
    this.applyFilter();
  },
  resetFilters() {
    this.setData({ conclusion: "all" });
    core.search("", { areaId: null }).then(() => this.refresh());
  },
  onCityChange(event) {
    const city = core.getState().cities[Number(event.detail.value)];
    if (city) core.selectCity(city.city_id).then(() => this.refresh());
  },
  openPlace(event) {
    const { id, zone } = event.currentTarget.dataset;
    wx.navigateTo({ url: "/pages/place/index?place_id=" + id + (zone ? "&zone_id=" + zone : "") });
  },
  goFavorites() {
    wx.switchTab({ url: "/pages/mine/index" });
  },
  goSpaces() {
    wx.navigateTo({ url: "/pages/spaces/index" });
  },
  onShareAppMessage() {
    return {
      title: "去之前，先看规则与现场。",
      path: "/pages/discovery/index",
      imageUrl: "/city-park.jpg",
    };
  },
  onShareTimeline() {
    return { title: "去之前，先看规则与现场。" };
  },
});
