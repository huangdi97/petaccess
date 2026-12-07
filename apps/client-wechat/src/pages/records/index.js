const core = require("../../shared/core.js");

const FACT_TYPES = [
  "observed_animal_present",
  "observed_rule_change",
  "observed_staff_response",
  "observed_facility",
];

Page({
  data: {
    banner: null,
    placeId: "",
    factIndex: 0,
    factTypes: FACT_TYPES,
    observedAt: "",
    note: "",
    observations: [],
    drafts: [],
    draftKindIndex: 0,
    draftKinds: [
      "animal_observation",
      "place_correction",
      "new_rule",
      "rule_change",
      "staff_response",
      "facility",
    ],
    draftNote: "",
  },

  onLoad() {
    const now = new Date();
    const pad = (value) => String(value).padStart(2, "0");
    this.setData({
      observedAt: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
      banner: core.getState().banner,
    });
  },

  onShow() {
    this.render();
  },

  async exportPackage(event) {
    const observationId = event.currentTarget.dataset.id;
    try {
      const document = await core.exportObservationPackage(observationId);
      wx.setClipboardData({
        data: document,
        success: () => wx.showToast({ title: "提交包已复制，请交给维护者", icon: "none" }),
      });
    } catch (error) {
      wx.showToast({ title: `导出失败：${error.message ?? error}`, icon: "none" });
    }
  },

  render() {
    const state = core.getState();
    this.setData({
      banner: state.banner,
      placeId: state.bundle ? state.bundle.place.place_id : this.data.placeId,
      observations: state.observations.map((item) => ({
        id: item.id,
        text: `${item.fact_type} · ${item.observed_at.slice(0, 10)}`,
        note: item.note || "",
        place: item.place_id.slice(0, 8),
      })),
      drafts: state.drafts.map((draft) => ({
        id: draft.id,
        text: `${draft.kind} · ${draft.state}`,
        place: draft.place_id.slice(0, 8),
      })),
    });
  },

  onPlaceInput(event) {
    this.setData({ placeId: event.detail.value });
  },
  onFactChange(event) {
    this.setData({ factIndex: Number(event.detail.value) });
  },
  onDateChange(event) {
    this.setData({ observedAt: event.detail.value });
  },
  onNoteInput(event) {
    this.setData({ note: event.detail.value });
  },
  onDraftKindChange(event) {
    this.setData({ draftKindIndex: Number(event.detail.value) });
  },
  onDraftNoteInput(event) {
    this.setData({ draftNote: event.detail.value });
  },

  addObservation() {
    if (!this.data.placeId) {
      wx.showToast({ title: "请先填写场所 ID", icon: "none" });
      return;
    }
    core
      .addObservation({
        placeId: this.data.placeId,
        factType: FACT_TYPES[this.data.factIndex],
        observedAt: this.data.observedAt,
        note: this.data.note || null,
      })
      .then(() => {
        this.setData({ note: "" });
        this.render();
        wx.showToast({ title: "已保存到本设备", icon: "none" });
      });
  },

  removeObservation(event) {
    core.deleteObservation(event.currentTarget.dataset.id).then(() => this.render());
  },

  addDraft() {
    if (!this.data.placeId) return;
    core
      .addDraft({
        kind: this.data.draftKinds[this.data.draftKindIndex],
        placeId: this.data.placeId,
        fields: { note: this.data.draftNote },
        sourceUrl: null,
        observedAt: this.data.observedAt,
      })
      .then(() => {
        this.setData({ draftNote: "" });
        this.render();
        wx.showToast({ title: "草稿仅保存在本设备", icon: "none" });
      });
  },

  exportDraft(event) {
    core.exportContributionDocument(event.currentTarget.dataset.id).then((document) => {
      wx.setClipboardData({ data: document });
      this.render();
      wx.showToast({ title: "已复制导出内容（未送达）", icon: "none" });
    });
  },

  removeDraft(event) {
    core.deleteDraft(event.currentTarget.dataset.id).then(() => this.render());
  },
});
