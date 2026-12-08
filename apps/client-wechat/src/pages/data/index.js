const core = require("../../shared/core.js");
const labels = require("../../page-helper.js");

Page({
  data: { banner: null, info: null, warnings: [], cities: [], fixture: false },

  onShow() {
    const state = core.getState();
    const info = core.datasetInfo();
    this.setData({
      banner: state.banner,
      fixture: info.status === "development_fixture",
      info: {
        version: info.version,
        publishedAt: info.publishedAt,
        status: labels.lifecycleLabel(info.status),
        coverage: info.coverage,
      },
      warnings: state.warnings,
      cities: state.cities.map(
        (city) =>
          `${city.display_name}：${city.place_count} 场所 · ${city.rule_count} 规则 · ${city.reality_count} 现场`,
      ),
    });
  },
});
