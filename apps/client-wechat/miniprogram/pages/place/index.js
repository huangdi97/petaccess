const core = require("../../shared/core.js");
const net = require("../../network.js");

const ROLES = ["browse_public_facts", "with_animal", "personal_coexistence_preference"];
const ROLE_LABELS = {
  browse_public_facts: "只浏览公共事实",
  with_animal: "按我的宠物判断",
  personal_coexistence_preference: "按我的共处偏好",
};
const labels = require("../../page-helper.js");

// Prototype timeline filters: 全部 / 动物观察 / 工作人员回应 / 设施相关.
const REALITY_CATEGORIES = [
  { key: "all", label: "全部" },
  { key: "animal", label: "动物观察" },
  { key: "staff", label: "工作人员回应" },
  { key: "facility", label: "设施相关" },
];
function categoryOf(type) {
  if (/animal_present|presence_observed|access_(allowed|denied)|media_report_incident/.test(type))
    return "animal";
  if (
    /staff|condition_enforced|operator_statement|complaint_and_enforcement|enforcement_practice|official_reply/.test(
      type,
    )
  )
    return "staff";
  if (/facility|signage|ugc_guide|scope_divergence/.test(type)) return "facility";
  return "other";
}
function dayLabel(day) {
  const now = new Date();
  const local = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const prefix = day === local(now) ? "今天 " : day === local(yesterday) ? "昨天 " : "";
  return prefix + day.slice(5).replace("-", "月") + "日";
}
function withDayHeads(rows, filter) {
  let lastDay = "";
  return rows
    .filter((row) => filter === "all" || row.category === filter)
    .map((row) => {
      const head = row.day !== lastDay;
      if (head) lastDay = row.day;
      return { ...row, dayHead: head, dayLabel: dayLabel(row.day) };
    });
}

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
    visibleReality: [],
    hasRealityFilters: false,
    realityFilter: "all",
    realityCategories: REALITY_CATEGORIES,
    facilities: [],
    sources: [],
    evidence: [],
    // Provenance is one tap away, per image, not three lines under every thumbnail.
    evidenceOpen: {},
    coverOpen: false,
    actions: core.ACTION_LIST,
    answers: [],
    animals: [],
    tabs: [
      { key: "overview", label: "概览" },
      { key: "space", label: "空间" },
      { key: "rules", label: "规则" },
      { key: "reality", label: "现场" },
      { key: "evidence", label: "证据" },
    ],
    tab: "overview",
    sourcesOpen: false,
    answer: null,
    answerStatus: null,
    summary: null,
    role: "browse_public_facts",
    favorite: false,
    follow: false,
    version: null,
    notFoundText: "该场所未包含在当前数据包中。可能已撤回、改名或尚未收录。",
    offline: false,
    offlineText: "",
    offlineDismissed: false,
    skeletonCards: [1, 2, 3],
  },

  async onLoad(query) {
    await getApp().globalData.ready;
    const placeId = query.place_id || "";
    this.initialTab = typeof query.tab === "string" ? query.tab : "";
    this.setData({ placeId, banner: core.getState().banner, version: core.datasetInfo().version });
    // A rejection here used to leave 正在读取场所数据 on screen forever.
    const fail = (error) => {
      this.setData({
        loading: false,
        missing: true,
        banner: `场所数据读取失败：${error instanceof Error ? error.message : String(error)}`,
      });
    };
    await core
      .openPlace(placeId)
      .then(() => {
        try {
          if (core.getState().bundle?.zones.some((zone) => zone.zone_id === query.zone_id))
            core.setZone(query.zone_id);
          this.render();
        } catch (error) {
          fail(error);
        }
      })
      .catch(fail)
      .finally(() => {
        if (this.data.loading) this.setData({ loading: false });
      });
  },

  onShow() {
    net.bindNetwork(this, () => core.datasetInfo());
    if (this.data.placeId && !this.data.loading) this.render();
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

  render() {
    const state = core.getState();
    const bundle = state.bundle;
    if (state.bundleError === "not_in_dataset" || !bundle) {
      this.setData({ loading: false, missing: true });
      return;
    }
    const sourcesById = new Map(bundle.sources.map((source) => [source.source_id, source]));
    const renderable = (url) => Boolean(url && /\.(png|jpe?g|webp|gif)$/i.test(url));
    // Evidence is what proves one specific claim; a cover proves nothing and never
    // appears in these lists.
    const evidenceFor = (targetType, targetId) =>
      bundle.media
        .filter(
          (item) =>
            item.role === "evidence" &&
            item.target_type === targetType &&
            item.target_id === targetId,
        )
        .map((item) => {
          const source = sourcesById.get(item.source_id);
          return {
            id: item.media_id,
            image: item.media_type === "image" && renderable(item.url) ? `/${item.url}` : null,
            poster: item.poster_url && renderable(item.poster_url) ? `/${item.poster_url}` : null,
            video: item.media_type === "video",
            caption: item.caption,
            captured: item.captured_at ? labels.shortTime(item.captured_at) : null,
            reviewed: item.reviewed_at ? labels.shortTime(item.reviewed_at) : null,
            rights: item.rights,

            credit: item.attribution,

            license: item.license,

            licenseUrl: item.license_url,
            sourceTitle: source ? source.title : "来源未收录",
            sourceUrl: source ? source.url : null,
          };
        });
    const zoneName = (zoneId) =>
      zoneId
        ? (bundle.zones.find((zone) => zone.zone_id === zoneId) || {}).display_name ||
          zoneId.slice(0, 8)
        : "全场所";
    const animals = core.queryAnimals();
    const answers = core.zoneAnswers(bundle);
    const selected = answers.find((row) => row.id === (state.zoneId || ""));
    const source = selected?.sourceIds.map((id) => sourcesById.get(id)).find(Boolean);
    const tabs = this.data.tabs.filter(
      ({ key }) =>
        (key !== "space" || bundle.facilities.length > 0 || bundle.operatorStatements.length > 0) &&
        (key !== "reality" || bundle.reality.length > 0),
    );
    const reality = [...bundle.reality]
      .sort((a, b) => b.observed_at.localeCompare(a.observed_at))
      .map((record) => {
        const source = sourcesById.get(record.source_id);
        const evidence = evidenceFor("observation", record.reality_id);
        const picture = evidence.find((item) => item.image || item.poster);
        const clock = record.observed_at.slice(11, 16);
        return {
          id: record.reality_id,
          day: core.formatDate(record.observed_at),
          time: clock === "00:00" || !clock ? "当日" : clock,
          factType: record.fact_type,
          category: categoryOf(record.fact_type),
          differs: Boolean(record.contradicts_rule_id),
          summary: record.summary || record.fact_type,
          observed: labels.shortTime(record.observed_at),
          zone: zoneName(record.zone_id),
          freshness: labels.freshnessLabel(record.freshness),
          sourceTitle: source ? source.title : "来源未收录",
          sourceUrl: source ? source.url : null,
          thumb: picture ? picture.image || picture.poster : null,
          evidence,
        };
      });
    this.setData({
      animals,
      answers,
      dining: core.diningRows(bundle),
      selected: selected || null,
      animalIndex: core.optionIndex(animals, state.queryAnimal),
      actionIndex: core.optionIndex(core.ACTION_LIST, state.action),
      sourceTitle: source?.title || "",
      tabs,
      loading: false,
      tab: tabs.some(({ key }) => key === this.initialTab) ? this.initialTab : this.data.tab,
      missing: false,
      banner: state.banner,
      name: bundle.place.display_name,
      meta: {
        category: labels.categoryLabel(bundle.place.category),
        area: bundle.place.administrative_area_name || "未收录区域",
        address: bundle.place.address || "未收录地址",
        updated: labels.shortTime(bundle.place.updated_at),
        aliases: (bundle.place.aliases || []).join(" · "),
      },
      operator: (bundle.operatorStatements || []).map((entry) => ({
        id: entry.statement_id,
        statement: entry.statement,
        claimant: entry.claimant,
        role: entry.role,
        decidedAt: labels.shortTime(entry.decided_at),
      })),
      rules: bundle.rules.map((rule) => {
        const source = sourcesById.get(rule.source_id);
        return {
          id: rule.id,
          scope: core.animalScopeLabel(rule.animal_scope),
          action: core.actionLabel(rule.action),
          effect: labels.effectLabel(rule.effect),
          effectKey: rule.effect,
          zone: zoneName(rule.zone_id),
          conditions: (rule.conditions || []).map(core.formatCondition).join(" · "),
          layer: labels.ruleLayerLabel(rule.rule_layer),
          valid: `${labels.shortTime(rule.effective_from)} → ${labels.shortTime(rule.effective_to)}`,
          verified: labels.shortTime(rule.last_verified_at),
          dispute:
            (bundle.disputes ?? [])
              .filter((item) => item.subject_type === "rule" && item.subject_id === rule.id)
              .map(
                (item) =>
                  `${item.status === "upheld" ? "异议成立" : "存在争议"}：${item.statement}${
                    item.resolution_note ? `（${item.resolution_note}）` : ""
                  }`,
              )[0] ?? null,
          sourceTitle: source ? source.title : "来源未记录",
          sourceUrl: source ? source.url : null,
          evidence: evidenceFor("rule", rule.id),
        };
      }),
      reality,
      visibleReality: withDayHeads(reality, this.data.realityFilter),
      hasRealityFilters: new Set(reality.map((row) => row.category)).size > 1,
      realityFilter: "all",
      facilities: bundle.facilities.map(
        (facility) =>
          `${facility.facility_type} · ${facility.purpose} · ${zoneName(facility.zone_id)}`,
      ),
      sources: bundle.sources.map((source) => ({
        id: source.source_id,
        title: source.title,
        meta: [source.issuer, labels.shortTime(source.retrieved_at)].filter(Boolean).join(" · "),
        url: source.url,
      })),
      placeholder: core.placeholderFor(bundle.place.category),
      cover:
        bundle.media
          .filter((item) => item.role === "cover")
          .map((item) => {
            const source = sourcesById.get(item.source_id);
            const show = item.media_type === "image" && renderable(item.url);
            return {
              src: show ? `/${item.url}` : null,
              hasImage: show,
              formatNote: show ? null : "该图片格式在小程序内不显示，请在网页端查看。",
              caption: item.caption,
              rights: item.rights,

              credit: item.attribution,

              license: item.license,

              licenseUrl: item.license_url,
              sourceTitle: source ? source.title : "来源未收录",
              sourceUrl: source ? source.url : null,
            };
          })[0] ?? null,
      evidence: bundle.evidence.map((entry) => ({
        id: entry.evidence_id,
        excerpt: entry.excerpt || "（未收录摘录）",
      })),
      answer: state.answer ? state.answer.normative_result.summary : null,
      answerStatus: state.answerStatus,
      summary: state.ruleSummary,
      role: state.queryRole,
      roleLabels: ROLES.map((code) => ROLE_LABELS[code]),
      roleIndex: Math.max(0, ROLES.indexOf(state.queryRole)),
      favorite: core.isFavorite(bundle.place.place_id),
      follow: core.isWatched(bundle.place.place_id),
    });
  },

  onRoleChange(event) {
    const role = ROLES[Number(event.detail.value)];
    core.setQueryRole(role).then(() => this.render());
  },

  onZone(event) {
    core.setZone(event.currentTarget.dataset.zone || null);
    this.render();
  },
  onActionChange(event) {
    core.setAction(this.data.actions[Number(event.detail.value)].value);
    this.render();
  },
  onAnimalChange(event) {
    core.setQueryAnimal(this.data.animals[Number(event.detail.value)].value);
    this.render();
  },
  async toggleFav() {
    const id = this.data.placeId;
    if (!id) return;
    const added = await core.toggleFavorite(id);
    this.setData({ favorite: added });
    wx.showToast({ title: added ? "已收藏" : "已取消收藏", icon: "none" });
  },
  async toggleFollow() {
    const id = this.data.placeId;
    if (!id) return;
    const added = await core.toggleWatch(id);
    this.setData({ follow: added });
    wx.showToast({ title: added ? "已关注此场所" : "已取消关注", icon: "none" });
  },
  toggleCover() {
    this.setData({ coverOpen: !this.data.coverOpen });
  },

  toggleFavorite() {
    const id = this.data.placeId;
    core.toggleFavorite(id).then((added) => {
      this.setData({ favorite: added });
      wx.showToast({ title: added ? "已收藏" : "已取消", icon: "none" });
    });
  },

  /** Back to the list even when this page is the entry point (share, scan, card). */
  goList() {
    const stack = getCurrentPages();
    if (stack.length > 1) {
      wx.navigateBack();
      return;
    }
    wx.navigateTo({ url: "/pages/spaces/index" });
  },

  toggleSources() {
    this.setData({ sourcesOpen: !this.data.sourcesOpen });
  },

  /** Jump to a section by id, opening the fold when the target is inside one. */
  onTabTap(event) {
    const key = event.currentTarget.dataset.key;
    if (key) this.setData({ tab: key });
  },
  onAnchorTap(event) {
    const target = event.currentTarget.dataset.target;
    const scroll = () => wx.pageScrollTo({ selector: `#${target}`, duration: 260, fail: () => {} });
    if (target === "q-sources" && !this.data.sourcesOpen) {
      this.setData({ sourcesOpen: true }, () => setTimeout(scroll, 60));
      return;
    }
    scroll();
  },

  toggleEvidence(event) {
    const id = event.currentTarget.dataset.id;
    this.setData({ [`evidenceOpen.${id}`]: !this.data.evidenceOpen[id] });
  },

  pickRealityFilter(event) {
    const key = event.currentTarget.dataset.key || "all";
    this.setData({
      realityFilter: key,
      visibleReality: withDayHeads(this.data.reality, key),
    });
  },

  goRecords() {
    const s = core.getState();
    getApp().globalData.recordTarget = { place: s.bundle?.place?.place_id, zone: s.zoneId };
    wx.switchTab({ url: "/pages/records/index" });
  },

  copyLink() {
    const url = `/pages/place/index?place_id=${this.data.placeId}&dataset_version=${this.data.version}`;
    wx.setClipboardData({ data: url });
  },

  goMap() {
    const app = getApp();
    app.globalData = app.globalData || {};
    app.globalData.focusPlace = this.data.placeId;
    wx.switchTab({ url: "/pages/map/index" });
  },
  fileDisputePlace() {
    wx.navigateTo({ url: "/pages/dispute/index?place_id=" + this.data.placeId });
  },
  fileClaim() {
    wx.navigateTo({ url: `/pages/claim/index?place_id=${this.data.placeId}` });
  },

  fileDispute(event) {
    const ruleId = event.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/dispute/index?place_id=${this.data.placeId}&rule_id=${ruleId}`,
    });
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

  onShareTimeline() {
    return {
      title: `${this.data.name || "PetAccess"} · 能不能带宠物进`,
      query: `place_id=${this.data.placeId}`,
    };
  },

  onShareAppMessage() {
    // Public facts only: no pet, no preferences, no private observations.
    return {
      title: `${this.data.name || "PetAccess"} · 动物准入与共处信息`,
      path: `/pages/place/index?place_id=${this.data.placeId}&dataset_version=${this.data.version}`,
      imageUrl: this.data.cover?.hasImage ? this.data.cover.src : this.data.placeholder,
    };
  },
});
