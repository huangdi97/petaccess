const core = require("../../shared/core.js");

Page({
  data: { places: [], cityName: "", banner: null, ready: false, version: null },

  async onShow() {
    const state = core.getState();
    const covers = await core.cityCovers(state.cityId);
    const city = state.cities.find((entry) => entry.city_id === state.cityId);
    this.setData({
      cityName: city ? city.display_name : "未选择",
      banner: state.banner,
      ready: state.ready,
      version: core.datasetInfo().version,
      places: state.places.map((place) => ({
        id: place.place_id,
        name: place.display_name,
        meta: [place.category, place.administrative_area_name, place.location ? null : "未收录坐标"]
          .filter(Boolean)
          .join(" · "),
        cover: covers[place.place_id] ?? null,
      })),
    });
  },

  openPlace(event) {
    wx.navigateTo({ url: `/pages/place/index?place_id=${event.currentTarget.dataset.id}` });
  },
});
