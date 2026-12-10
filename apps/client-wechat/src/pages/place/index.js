const core = require("../../shared/core.js");

const ROLES = ["browse_public_facts", "with_animal", "personal_coexistence_preference"];
const ROLE_LABELS = {
  browse_public_facts: "只浏览公共事实",
  with_animal: "按我的宠物判断",
  personal_coexistence_preference: "按我的共处偏好",
};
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
    // Provenance is one tap away, per image, not three lines under every thumbnail.
    evidenceOpen: {},
    anchors: [
      { id: "q-answer", label: "能不能进" },
      { id: "q-reality", label: "亲眼见过吗" },
      { id: "q-rules", label: "怎么规定的" },
      { id: "q-operator", label: "管理方怎么说" },
      { id: "q-facilities", label: "条件" },
      { id: "q-sources", label: "依据" },
    ],
    sourcesOpen: false,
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
    // A rejection here used to leave 正在读取场所数据 on screen forever.
    const fail = (error) => {
      this.setData({
        loading: false,
        missing: false,
        banner: `场所数据读取失败：${error instanceof Error ? error.message : String(error)}`,
      });
    };
    core
      .openPlace(placeId)
      .then(() => {
        try {
          this.render();
        } catch (error) {
          fail(error);
        }
      })
      .catch(fail)
      .finally(() => {
        if (this.data.loading) this.setData({ loading: false });
      });
    // Watchdog: a slow dataset must say so instead of spinning silently.
    setTimeout(() => {
      if (this.data.loading) {
        this.setData({ loading: false, banner: "场所数据读取较慢，请下拉重试或返回列表" });
      }
    }, 4000);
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
    this.setData({
      loading: false,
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
          scope: labels.scopeLabel(rule.animal_scope),
          action: labels.actionLabel(rule.action),
          effect: labels.effectLabel(rule.effect),
          effectKey: rule.effect,
          zone: zoneName(rule.zone_id),
          conditions: (rule.conditions || [])
            .map((condition) => labels.conditionLabel(condition.condition_type))
            .join(" · "),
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
      reality: bundle.reality.map((record) => {
        const source = sourcesById.get(record.source_id);
        return {
          id: record.reality_id,
          summary: record.summary || record.fact_type,
          observed: labels.shortTime(record.observed_at),
          zone: zoneName(record.zone_id),
          freshness: labels.freshnessLabel(record.freshness),
          sourceTitle: source ? source.title : "来源未收录",
          sourceUrl: source ? source.url : null,
          evidence: evidenceFor("observation", record.reality_id),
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
    });
  },

  onRoleChange(event) {
    const role = ROLES[Number(event.detail.value)];
    core.setQueryRole(role).then(() => this.render());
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

  goRecords() {
    wx.switchTab({ url: "/pages/records/index" });
  },

  copyLink() {
    const url = `/pages/place/index?place_id=${this.data.placeId}&dataset_version=${this.data.version}`;
    wx.setClipboardData({ data: url });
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
    };
  },
});
