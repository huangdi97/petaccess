const core = require("../../shared/core.js");

const FACT_TYPE_LABELS = {
  observed_animal_present: "看到动物出现",
  observed_rule_change: "规则发生变化",
  observed_staff_response: "工作人员响应",
  observed_facility: "设施情况",
  presence_observed: "看到动物在场",
  access_denied: "被拒绝进入",
  access_allowed: "被允许进入",
  signage_seen: "看到标识",
  staff_statement: "工作人员说明",
};
const DRAFT_KIND_LABELS = {
  animal_observation: "现场观察",
  place_correction: "场所资料纠错",
  new_rule: "新增规则",
  rule_change: "规则变化",
  staff_response: "工作人员响应",
  facility: "设施情况",
  new_place: "发现新场所",
};
const DRAFT_STATE_LABELS = { draft: "草稿", exported: "已导出", submitted: "已提交" };
const labelOf = (map, value, fallback) => (value ? (map[value] ?? value) : fallback);

const DRAFT_KINDS = [
  "animal_observation",
  "place_correction",
  "new_rule",
  "rule_change",
  "staff_response",
  "facility",
];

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
    factTypes: FACT_TYPES.map((code) => FACT_TYPE_LABELS[code] ?? code),
    observedAt: "",
    note: "",
    observations: [],
    drafts: [],
    step: 1,
    mode: "observe",
    sourceUrl: "",
    saving: false,
    draftKindIndex: 0,
    draftKinds: DRAFT_KINDS.map((code) => DRAFT_KIND_LABELS[code] ?? code),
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
        text: `${labelOf(FACT_TYPE_LABELS, item.fact_type, "类型未填")} · ${item.observed_at.slice(0, 10)}`,
        note: item.note || "",
        place: state.placeNames[item.place_id] ?? "未关联场所",
      })),
      drafts: state.drafts.map((draft) => ({
        id: draft.id,
        text: `${labelOf(DRAFT_KIND_LABELS, draft.kind, "类别未填")} · ${labelOf(DRAFT_STATE_LABELS, draft.state, "状态未记录")}`,
        place: state.placeNames[draft.place_id] ?? "未关联场所",
      })),
    });
  },

  onModeChange(event) {
    this.setData({ mode: event.currentTarget.dataset.mode });
  },

  onSourceInput(event) {
    this.setData({ sourceUrl: event.detail.value });
  },

  nextStep() {
    if (this.data.step === 2) {
      if (!this.data.placeId) {
        wx.showToast({ title: "请填写场所 ID", icon: "none" });
        return;
      }
      if (this.data.note.trim().length < 10) {
        wx.showToast({ title: "说明至少 10 个字", icon: "none" });
        return;
      }
    }
    if (this.data.step < 4) this.setData({ step: this.data.step + 1 });
  },

  prevStep() {
    if (this.data.step > 1) this.setData({ step: this.data.step - 1 });
  },

  /** 四步流程的最后一步：只写本设备，绝不发送。观察与草稿在这里同路分流。 */
  saveWizard() {
    if (!this.data.placeId || this.data.note.trim().length < 10) {
      wx.showToast({ title: "内容不完整", icon: "none" });
      return;
    }
    this.setData({ saving: true });
    const done = () => {
      this.setData({ saving: false, step: 1, note: "", sourceUrl: "" });
      this.render();
      wx.showToast({ title: "已保存到本设备", icon: "none" });
    };
    const failed = () => this.setData({ saving: false });
    const request =
      this.data.mode === "draft"
        ? core.addDraft({
            kind: DRAFT_KINDS[this.data.draftKindIndex],
            placeId: this.data.placeId,
            fields: { note: this.data.note, fact_type: FACT_TYPES[this.data.factIndex] },
            sourceUrl: this.data.sourceUrl || null,
            observedAt: this.data.observedAt,
          })
        : core.addObservation({
            placeId: this.data.placeId,
            factType: FACT_TYPES[this.data.factIndex],
            observedAt: this.data.observedAt,
            note: this.data.note,
          });
    request.then(done).catch(failed);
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
        kind: DRAFT_KINDS[this.data.draftKindIndex],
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
