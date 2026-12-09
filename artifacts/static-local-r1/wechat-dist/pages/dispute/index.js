const core = require("../../shared/core.js");

/** Same package the web client files; the mini program hands it over as text. */
const TERMS_VERSION = "2026-12-07";
const REASONS = [
  { code: "factually_wrong", label: "事实与现场不符" },
  { code: "out_of_date", label: "已过时 / 规则已变更" },
  { code: "not_this_venue", label: "不是这个场所" },
  { code: "unfair_characterisation", label: "描述带有不当评价" },
  { code: "rights_issue", label: "涉及权利（肖像/版权）" },
];

Page({
  data: {
    placeId: "",
    ruleId: "",
    reasons: REASONS,
    reasonIndex: 0,
    statement: "",
    filedBy: "",
    agreed: false,
    banner: null,
  },

  onLoad(query) {
    this.setData({
      placeId: query.place_id || "",
      ruleId: query.rule_id || "",
      banner: core.getState().banner,
    });
  },

  pickReason(event) {
    this.setData({ reasonIndex: Number(event.detail.value) });
  },

  onStatement(event) {
    this.setData({ statement: event.detail.value });
  },

  onFiledBy(event) {
    this.setData({ filedBy: event.detail.value });
  },

  toggleAgreed() {
    this.setData({ agreed: !this.data.agreed });
  },

  /** Native back exists, but a visible one helps when the page is the entry. */
  goBack() {
    const stack = getCurrentPages();
    if (stack.length > 1) {
      wx.navigateBack();
      return;
    }
    wx.navigateTo({ url: "/pages/spaces/index" });
  },

  submit() {
    const { agreed, statement, placeId, ruleId, reasonIndex, filedBy } = this.data;
    if (!agreed) {
      wx.showToast({ title: "请先阅读并同意用户协议", icon: "none" });
      return;
    }
    if (statement.trim().length < 10) {
      wx.showToast({ title: "请写清理由（至少 10 个字）", icon: "none" });
      return;
    }
    const document = {
      schema: "petaccess-dispute/1",
      exported_at: new Date().toISOString(),
      dispute: {
        place_id: placeId,
        subject_type: "rule",
        subject_id: ruleId,
        reason_code: REASONS[reasonIndex].code,
        statement: statement.trim(),
        filed_by: filedBy.trim() || "未署名",
      },
      terms: { version: TERMS_VERSION, accepted_at: new Date().toISOString() },
      delivery_status: "EXPORTED_BY_USER",
      not_delivered: true,
    };
    wx.setClipboardData({
      data: JSON.stringify(document, null, 2),
      success: () => wx.showToast({ title: "异议包已复制，请交给维护者", icon: "none" }),
    });
  },
});
