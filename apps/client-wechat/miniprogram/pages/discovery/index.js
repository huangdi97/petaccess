const core = require("../../shared/core.js");

Page({
  data: {
    text: "",
    cities: [],
    cityIndex: 0,
    places: [],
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
    const hasQuery = this.data.text.trim().length > 0;
    this.setData({
      cities,
      cityIndex,
      hasQuery,
      places: (hasQuery ? state.places : []).map((place) => ({
        id: place.place_id,
        name: place.display_name,
        meta: [place.category, place.administrative_area_name].filter(Boolean).join(" · "),
        cover: covers[place.place_id] ?? null,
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
  },

  onInput(event) {
    this.setData({ text: event.detail.value });
    core.search(event.detail.value).then(() => this.refresh());
  },

  onSearch() {
    core.search(this.data.text).then(() => this.refresh());
  },

  onCityChange(event) {
    const city = core.getState().cities[Number(event.detail.value)];
    if (city) core.selectCity(city.city_id).then(() => this.refresh());
  },

  openPlace(event) {
    wx.navigateTo({ url: `/pages/place/index?place_id=${event.currentTarget.dataset.id}` });
  },

  goSpaces() {
    wx.switchTab({ url: "/pages/spaces/index" });
  },
});
