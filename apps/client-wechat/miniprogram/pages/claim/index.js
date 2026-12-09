const core = require("../../shared/core.js");

/** Same claim package the web client files; handed over as text, never uploaded. */
const TERMS_VERSION = "2026-12-07";

Page({
  data: {
    placeId: "",
    name: "",
    claimant: "",
    role: "管理方",
    proof: "",
    agreed: false,
    banner: null,
  },

  onLoad(query) {
    const state = core.getState();
    const place = (state.places || []).find((item) => item.place_id === query.place_id);
    this.setData({
      placeId: query.place_id || "",
      name: place ? place.display_name : "",
      banner: state.banner,
    });
  },

  onClaimant(event) {
    this.setData({ claimant: event.detail.value });
  },
  onRole(event) {
    this.setData({ role: event.detail.value });
  },
  onProof(event) {
    this.setData({ proof: event.detail.value });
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
    const { agreed, proof, placeId, claimant, role } = this.data;
    if (!agreed) {
      wx.showToast({ title: "请先阅读并同意用户协议", icon: "none" });
      return;
    }
    if (proof.trim().length < 20) {
      wx.showToast({ title: "请写清证明方式（至少 20 个字）", icon: "none" });
      return;
    }
    const document = {
      schema: "petaccess-claim/1",
      exported_at: new Date().toISOString(),
      claim: {
        place_id: placeId,
        claimant: claimant.trim() || "未署名",
        role: role.trim() || "管理方",
        proof: proof.trim(),
      },
      terms: { version: TERMS_VERSION, accepted_at: new Date().toISOString() },
      delivery_status: "EXPORTED_BY_USER",
      not_delivered: true,
    };
    wx.setClipboardData({
      data: JSON.stringify(document, null, 2),
      success: () => wx.showToast({ title: "认领申请已复制，请交给维护者", icon: "none" }),
    });
  },
});
