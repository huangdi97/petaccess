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
    banner: null,
    city: "",
    total: 0,
    text: "",
    cats: CATS,
    cat: "all",
    canFilter: false,
    role: "",
    animals: [],
    animalIndex: 0,
    actions: core.ACTION_LIST,
    actionIndex: 0,
    areas: [],
    areaIndex: 0,
    markers: [],
    showMap: false,
    mapCenter: null,
    mapNote: null,
    chosen: null,
    places: [],
    ready: false,
    offline: false,
    offlineText: "",
    offlineDismissed: false,
    skeletonCards: [1, 2, 3],
  },

  async onShow() {
    await getApp().globalData.ready;
    net.bindNetwork(this, () => core.datasetInfo());
    await this.refresh();
    const focus = getApp().globalData.focusPlace;
    if (focus) {
      getApp().globalData.focusPlace = null;
      const row = this.data.places.find((item) => item.id === focus);
      if (row) this.setData({ chosen: row });
    }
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
    const state = core.getState();
    const all = await core.discoveryRows();
    const city = state.cityId
      ? await core.getRuntimeOrNull()?.publicRepository.loadCity(state.cityId)
      : null;
    const latestByPlace = {};
    for (const record of city?.reality ?? []) {
      const current = latestByPlace[record.place_id];
      if (!current || record.observed_at > current.date) {
        latestByPlace[record.place_id] = {
          date: (record.observed_at || "").slice(0, 10),
          summary: record.summary || "",
        };
      }
    }
    this.latestByPlace = latestByPlace;
    const areas = [{ id: "", name: "全部区域" }, ...state.placeAreas];
    const animals = core.queryAnimals();
    const role = state.queryRole;
    this.rows = all;
    this.setData({
      ready: state.ready,
      banner: state.banner,
      city: state.cities.find((item) => item.city_id === state.cityId)?.display_name || "",
      total: all.length,
      text: state.searchText,
      role,
      canFilter: role !== "browse_public_facts",
      animals,
      animalIndex: core.optionIndex(animals, state.queryAnimal),
      actionIndex: core.optionIndex(core.ACTION_LIST, state.action),
      areas,
      areaIndex: Math.max(
        0,
        areas.findIndex((item) => item.id === state.searchAreaId),
      ),
      cats: this.data.cats.map((item) => ({
        ...item,
        count:
          item.key === "all"
            ? all.length
            : all.filter((row) => row.categoryKey === item.key).length,
      })),
    });
    this.applyView();
  },

  applyView() {
    const state = core.getState();
    const fictional = state.cityId === "demo";
    const rows = (this.rows || []).filter(
      (row) => this.data.cat === "all" || row.categoryKey === this.data.cat,
    );
    // 底图不随筛选消失，但点位跟着筛选走：点「餐饮」就只看到餐厅的点。
    const anyLocated = (this.rows || []).some(
      (row) => typeof row.latitude === "number" && typeof row.longitude === "number",
    );
    const located = fictional
      ? []
      : rows.filter((row) => typeof row.latitude === "number" && typeof row.longitude === "number");
    this.markerRows = located;
    const tone = (row) => {
      const verdict = row.answers.find((item) => item.status !== "UNKNOWN") || row.answers[0];
      switch (verdict?.status) {
        case "MATCH":
          return "allowed";
        case "CONDITIONAL":
          return "conditional";
        case "RESTRICTED":
          return "prohibited";
        default:
          return "unknown";
      }
    };
    const markers = located.map((row, index) => ({
      id: index + 1,
      latitude: row.latitude,
      longitude: row.longitude,
      title: row.name,
      iconPath: `/placeholders/marker-${tone(row)}.png`,
      width: 26,
      height: 32,
      callout: { content: row.name, display: "BYCLICK", padding: 6, borderRadius: 6, fontSize: 12 },
    }));
    const places = rows.map((row) => ({
      ...row,
      verdict: row.answers.find((item) => item.status !== "UNKNOWN") || row.answers[0] || null,
      latestNote: this.latestByPlace?.[row.id] ?? null,
      fav: core.isFavorite(row.id),
    }));
    const chosenId = this.data.chosen?.id;
    this.setData({
      places,
      markers,
      mapCenter: markers[0]
        ? { latitude: markers[0].latitude, longitude: markers[0].longitude }
        : null,
      showMap: !fictional && anyLocated,
      mapNote: fictional
        ? "虚构城市不接真实底图，按分类浏览。"
        : markers.length
          ? null
          : anyLocated
            ? "该筛选下没有带坐标的场所，换个分类试试。"
            : "当前城市还没有带坐标的场所。",
      chosen: chosenId ? (places.find((item) => item.id === chosenId) ?? null) : null,
    });
  },

  pickCat(event) {
    this.setData({ cat: event.currentTarget.dataset.key || "all" });
    this.applyView();
  },
  onInput(event) {
    this.setData({ text: event.detail.value });
    core.search(event.detail.value).then(() => this.refresh());
  },
  clearInput() {
    this.setData({ text: "" });
    core.search("").then(() => this.refresh());
  },
  onSearch() {
    core.search(this.data.text).then(() => this.refresh());
  },
  onAnimalChange(event) {
    core.setQueryAnimal(this.data.animals[Number(event.detail.value)].value);
    this.refresh();
  },
  onActionChange(event) {
    core.setAction(core.ACTION_LIST[Number(event.detail.value)].value);
    this.refresh();
  },
  onAreaChange(event) {
    const area = this.data.areas[Number(event.detail.value)];
    core.setSearchArea(area.id || null).then(() => this.refresh());
  },
  onMarkerTap(event) {
    const row = this.markerRows?.[event.detail.markerId - 1];
    if (!row) return;
    this.setData({ chosen: this.data.places.find((item) => item.id === row.id) ?? null });
  },
  openChosen() {
    const row = this.data.chosen;
    if (!row) return;
    wx.navigateTo({ url: "/pages/place/index?place_id=" + row.id });
  },
  closeSheet() {
    this.setData({ chosen: null });
  },
  async toggleFav() {
    const row = this.data.chosen;
    if (!row) return;
    const added = await core.toggleFavorite(row.id);
    wx.showToast({ title: added ? "已收藏" : "已取消收藏", icon: "none" });
    this.applyView();
  },
  openChosenReality() {
    const row = this.data.chosen;
    if (!row) return;
    wx.navigateTo({ url: "/pages/place/index?place_id=" + row.id + "&tab=reality" });
  },
  openPlace(event) {
    wx.navigateTo({ url: "/pages/place/index?place_id=" + event.currentTarget.dataset.id });
  },
  switchCity() {
    wx.switchTab({ url: "/pages/discovery/index" });
  },
});
