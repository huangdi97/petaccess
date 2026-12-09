const core = require("../../shared/core.js");

/** Verdict filter labels; the codes stay English in the data, never on screen. */
const CONCLUSION_LABELS = {
  all: "全部",
  allowed: "允许",
  conditional: "有条件",
  prohibited: "禁止",
};
const CONCLUSIONS = ["all", "allowed", "conditional", "prohibited"];

Page({
  data: {
    text: "",
    cities: [],
    cityIndex: 0,
    places: [],
    all: [],
    areas: [],
    areaBars: [],
    favoriteCount: 0,
    cityName: "",
    coverageLine: "",
    areaIndex: 0,
    conclusion: "all",
    conclusionCodes: CONCLUSIONS,
    conclusionLabels: CONCLUSIONS.map((code) => CONCLUSION_LABELS[code]),
    canFilter: false,
    hasQuery: false,
    reason: "",
    banner: null,
    version: null,
    coverage: null,
    ready: false,
    error: null,
  },

  onShow() {
    this.refresh();
  },

  async refresh() {
    const state = core.getState();
    const covers = await core.cityCovers(state.cityId);
    const cities = state.cities.map((city) => city.display_name);
    const cityIndex = Math.max(
      0,
      state.cities.findIndex((city) => city.city_id === state.cityId),
    );
    const hasQuery = this.data.text.trim().length > 0 || (state.searchAreaId ?? "") !== "";
    const canFilter = state.queryRole !== "browse_public_facts";

    this.setData({
      cities,
      cityIndex,
      hasQuery,
      favoriteCount: (core.getState().favorites || []).length,
      canFilter,
      conclusion: canFilter ? this.data.conclusion : "all",
      areas: [{ id: "", name: "全部区域" }, ...state.placeAreas],
      areaBars: state.placeAreas.map((area) => ({
        name: area.name,
        count: area.count,
        width: Math.round(
          (area.count / Math.max(1, ...state.placeAreas.map((a) => a.count))) * 100,
        ),
      })),
      cityName:
        state.cities.find((city) => city.city_id === state.cityId)?.display_name ?? "未选择城市",
      areaIndex: Math.max(
        0,
        [{ id: "" }, ...state.placeAreas].findIndex(
          (area) => area.id === (state.searchAreaId ?? ""),
        ),
      ),
      all: (hasQuery ? state.places : []).map((place) => ({
        id: place.place_id,
        name: place.display_name,
        meta: [place.category, place.administrative_area_name].filter(Boolean).join(" · "),
        cover: covers[place.place_id] ?? null,
        counts: state.contextSummary[place.place_id] ?? null,
      })),
      reason:
        state.searchReason === "no_match"
          ? "没有匹配的场所，换个名称或别名试试。"
          : state.searchReason === "city_not_loaded"
            ? "当前城市尚未收录场所。这不是「没有动物准入规则」。"
            : "",
      banner: state.banner,
      version: core.datasetInfo().version,
      coverage: core.datasetInfo().coverage,
      ready: state.ready,
      error: state.error,
    });
    this.applyFilter();
  },

  /** Filtering happens on the already-loaded rows: no second query, no flicker. */
  applyFilter() {
    const conclusion = this.data.conclusion;
    const places = this.data.all.filter((place) => {
      if (conclusion === "all") return true;
      if (!place.counts) return false;
      if (conclusion === "allowed") {
        return place.counts.prohibited === 0 && place.counts.conditional === 0;
      }
      if (conclusion === "conditional") return place.counts.conditional > 0;
      return place.counts.prohibited > 0;
    });
    this.setData({ places });
  },

  onInput(event) {
    this.setData({ text: event.detail.value });
    core.search(event.detail.value).then(() => this.refresh());
  },

  clearInput() {
    this.setData({ text: "" });
    core.search("").then(() => this.refresh());
  },

  goFavorites() {
    wx.switchTab({ url: "/pages/mine/index" });
  },

  onSearch() {
    core.search(this.data.text).then(() => this.refresh());
  },

  onAreaChange(event) {
    const index = Number(event.detail.value);
    const area = this.data.areas[index];
    this.setData({ areaIndex: index });
    core.setSearchArea(area && area.id ? area.id : null).then(() => this.refresh());
  },

  onConclusion(event) {
    const index = Number(event.currentTarget.dataset.index);
    if (!this.data.canFilter && CONCLUSIONS[index] !== "all") return;
    this.setData({ conclusion: CONCLUSIONS[index] });
    this.applyFilter();
  },

  onCityChange(event) {
    const city = core.getState().cities[Number(event.detail.value)];
    if (city) core.selectCity(city.city_id).then(() => this.refresh());
  },

  openPlace(event) {
    wx.navigateTo({ url: `/pages/place/index?place_id=${event.currentTarget.dataset.id}` });
  },

  goSpaces() {
    wx.navigateTo({ url: "/pages/spaces/index" });
  },

  /** Sharing carries the public entry, never the person's pet or preferences. */
  onShareAppMessage() {
    return {
      title: "出门前先查一下：这里能不能带宠物进",
      path: "/pages/discovery/index",
    };
  },

  onShareTimeline() {
    return { title: "出门前先查一下：这里能不能带宠物进" };
  },
});
