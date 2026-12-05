const core = require("../../shared/core.js");
const labels = require("../../page-helper.js");

Page({
  data: {
    placeId: "",
    loading: true,
    missing: false,
    banner: null,
    name: "",
    meta: {},
    rules: [],
    reality: [],
    facilities: [],
    sources: [],
    evidence: [],
    answer: null,
    answerStatus: null,
    summary: null,
    role: "browse_public_facts",
    favorite: false,
    version: null,
    notFoundText: "该场所未包含在当前数据包中。可能已撤回、改名或尚未收录。",
  },

  onLoad(query) {
    const placeId = query.place_id || "";
    this.setData({ placeId, banner: core.getState().banner, version: core.datasetInfo().version });
    core.openPlace(placeId).then(() => this.render());
  },

  onShow() {
    if (this.data.placeId) this.render();
  },

  render() {
    const state = core.getState();
    const bundle = state.bundle;
    if (state.bundleError === "not_in_dataset" || !bundle) {
      this.setData({ loading: false, missing: true });
      return;
    }
    const sourcesById = new Map(bundle.sources.map((source) => [source.source_id, source]));
    const zoneName = (zoneId) =>
      zoneId
        ? (bundle.zones.find((zone) => zone.zone_id === zoneId) || {}).display_name ||
          zoneId.slice(0, 8)
        : "全场所";
    this.setData({
      loading: false,
      missing: false,
      banner: state.banner,
      name: bundle.place.display_name,
      meta: {
        category: bundle.place.category,
        area: bundle.place.administrative_area_name || "未收录区域",
        address: bundle.place.address || "未收录地址",
        coordinate: bundle.place.location ? "已收录坐标" : "未收录坐标",
        updated: labels.shortTime(bundle.place.updated_at),
        aliases: (bundle.place.aliases || []).join(" · "),
      },
      rules: bundle.rules.map((rule) => {
        const source = sourcesById.get(rule.source_id);
        return {
          id: rule.id,
          scope: labels.scopeLabel(rule.animal_scope),
          action: labels.actionLabel(rule.action),
          effect: labels.effectLabel(rule.effect),
          effectKey: rule.effect,
          zone: zoneName(rule.zone_id),
          conditions: (rule.conditions || [])
            .map((condition) => labels.conditionLabel(condition.condition_type))
            .join(" · "),
          layer: rule.rule_layer || "层级未记录",
          valid: `${labels.shortTime(rule.effective_from)} → ${labels.shortTime(rule.effective_to)}`,
          verified: labels.shortTime(rule.last_verified_at),
          sourceTitle: source ? source.title : "来源未记录",
          sourceUrl: source ? source.url : null,
        };
      }),
      reality: bundle.reality.map((record) => {
        const source = sourcesById.get(record.source_id);
        return {
          id: record.reality_id,
          summary: record.summary || record.fact_type,
          observed: labels.shortTime(record.observed_at),
          zone: zoneName(record.zone_id),
          freshness: record.freshness,
          sourceTitle: source ? source.title : "来源未收录",
          sourceUrl: source ? source.url : null,
        };
      }),
      facilities: bundle.facilities.map(
        (facility) =>
          `${facility.facility_type} · ${facility.purpose} · ${zoneName(facility.zone_id)}`,
      ),
      sources: bundle.sources.map((source) => ({
        id: source.source_id,
        title: source.title,
        meta: [
          source.source_type,
          source.directness,
          source.issuer,
          labels.shortTime(source.retrieved_at),
        ]
          .filter(Boolean)
          .join(" · "),
        url: source.url,
      })),
      media: bundle.media.length
        ? (() => {
            const first = bundle.media[0];
            const source = sourcesById.get(first.source_id);
            // WeChat renders raster images only; an SVG stays a caption plus a link.
            const renderable = /\.(png|jpe?g|webp|gif)$/i.test(first.url);
            return {
              caption: first.caption,
              rights: first.rights,
              src: renderable ? first.url : null,
              hasImage: renderable,
              formatNote: renderable ? null : "该图片格式在小程序内不显示，请在网页端查看。",
              sourceTitle: source ? source.title : "来源未收录",
              sourceUrl: source ? source.url : null,
            };
          })()
        : null,
      evidence: bundle.evidence.map((entry) => ({
        id: entry.evidence_id,
        excerpt: entry.excerpt || "（未收录摘录）",
      })),
      answer: state.answer ? state.answer.normative_result.summary : null,
      answerStatus: state.answerStatus,
      summary: state.ruleSummary,
      role: state.queryRole,
      favorite: core.isFavorite(bundle.place.place_id),
    });
  },

  toggleRole() {
    core
      .setQueryRole(this.data.role === "with_animal" ? "browse_public_facts" : "with_animal")
      .then(() => this.render());
  },

  toggleFavorite() {
    const id = this.data.placeId;
    core.toggleFavorite(id).then((added) => {
      this.setData({ favorite: added });
      wx.showToast({ title: added ? "已收藏" : "已取消", icon: "none" });
    });
  },

  goRecords() {
    wx.switchTab({ url: "/pages/records/index" });
  },

  copyLink() {
    const url = `/pages/place/index?place_id=${this.data.placeId}&dataset_version=${this.data.version}`;
    wx.setClipboardData({ data: url });
  },

  openSource(event) {
    const url = event.currentTarget.dataset.url;
    if (!url) return;
    // Mini programs cannot open an external page, so the link is handed to the user
    // rather than pretending we host the source.
    wx.setClipboardData({
      data: url,
      success: () => wx.showToast({ title: "链接已复制，可在浏览器打开", icon: "none" }),
    });
  },

  onShareAppMessage() {
    // Public facts only: no pet, no preferences, no private observations.
    return {
      title: `${this.data.name || "PetAccess"} · 动物准入与共处信息`,
      path: `/pages/place/index?place_id=${this.data.placeId}&dataset_version=${this.data.version}`,
    };
  },
});
