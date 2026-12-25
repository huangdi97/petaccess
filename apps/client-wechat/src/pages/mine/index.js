const core = require("../../shared/core.js");

const STORAGE_LABELS = {
  wx: "微信本机存储",
  "wx-storage": "微信本机存储",
  indexeddb: "浏览器本机数据库",
  localstorage: "浏览器本机存储",
  memory: "临时内存（关闭即失）",
};
const storageLabel = (kind) => (kind ? (STORAGE_LABELS[kind] ?? kind) : "未记录");

const ROLES = ["browse_public_facts", "with_animal", "personal_coexistence_preference"];
const ROLE_LABELS = {
  browse_public_facts: "只浏览公共事实",
  with_animal: "按我的宠物判断",
  personal_coexistence_preference: "按我的共处偏好",
};

Page({
  data: {
    banner: null,
    favorites: [],
    importText: "",
    watches: [],
    viewed: [],
    role: "browse_public_facts",
    storageKind: "",
    pets: 0,
    observations: 0,
    drafts: 0,
  },

  async onShow() {
    await getApp().globalData.ready;
    const state = core.getState();
    this.setData({
      banner: state.banner,
      role: state.queryRole,
      roleLabels: ROLES.map((code) => ROLE_LABELS[code]),
      roleIndex: Math.max(0, ROLES.indexOf(state.queryRole)),
      storageKind: storageLabel(state.storageKind),
      pets: state.pets.length,
      observations: state.observations.length,
      drafts: state.drafts.length,
      favorites: state.favorites.map((favorite) => ({
        id: favorite.place_id,
        label: state.placeNames[favorite.place_id] || "查看已收藏场所",
        city:
          state.cities.find((city) => city.city_id === favorite.city_id)?.display_name ||
          "城市待确认",
      })),
      viewed: (state.history ?? [])
        .filter((entry) => state.placeNames[entry.place_id])
        .slice(0, 5)
        .map((entry) => ({
          id: entry.place_id,
          label: state.placeNames[entry.place_id],
          city:
            state.cities.find((city) => city.city_id === entry.city_id)?.display_name ||
            "城市待确认",
        })),
      watches: (state.watches ?? []).map((watch) => ({
        id: watch.place_id,
        label: state.placeNames[watch.place_id] || "查看已关注场所",
        city:
          state.cities.find((city) => city.city_id === watch.city_id)?.display_name || "城市待确认",
      })),
    });
  },

  openPets() {
    wx.navigateTo({ url: "/pages/pets/index" });
  },

  onRoleChange(event) {
    const role = ROLES[Number(event.detail.value)];
    core.setQueryRole(role).then(() => this.onShow());
  },

  toggleRole() {
    core
      .setQueryRole(this.data.role === "with_animal" ? "browse_public_facts" : "with_animal")
      .then(() => this.onShow());
  },

  openPlace(event) {
    wx.navigateTo({ url: `/pages/place/index?place_id=${event.currentTarget.dataset.id}` });
  },

  goRecords() {
    wx.switchTab({ url: "/pages/records/index" });
  },

  goClaim() {
    wx.navigateTo({ url: "/pages/claim/index" });
  },

  goMessages() {
    wx.navigateTo({ url: "/pages/messages/index" });
  },

  goReview() {
    wx.navigateTo({ url: "/pages/review/index" });
  },

  goData() {
    wx.navigateTo({ url: "/pages/data/index" });
  },
  goAbout() {
    wx.navigateTo({ url: "/pages/about/index" });
  },

  goPrivacy() {
    wx.navigateTo({ url: "/pages/privacy/index" });
  },

  goTerms() {
    wx.navigateTo({ url: "/pages/terms/index" });
  },

  onImportInput(event) {
    this.setData({ importText: event.detail.value });
  },

  async importAll() {
    const raw = this.data.importText || "";
    if (!raw.trim()) {
      wx.showToast({ title: "请先粘贴 JSON", icon: "none" });
      return;
    }
    try {
      const result = await core.importPersonal(raw);
      this.setData({ importText: "" });
      await this.onShow();
      wx.showToast({ title: `已导入 ${result.imported} 条`, icon: "none" });
    } catch (error) {
      wx.showToast({
        title: error instanceof Error ? error.message.slice(0, 18) : "导入失败",
        icon: "none",
      });
    }
  },

  clearAll() {
    wx.showModal({
      title: "清除本设备数据",
      content: "会删除宠物、收藏、观察与草稿，且无法恢复。继续？",
      success: (result) => {
        if (!result.confirm) return;
        core.clearPersonalData().then(() => {
          this.onShow();
          wx.showToast({ title: "已清除", icon: "none" });
        });
      },
    });
  },

  exportAll() {
    core.exportPersonalDocument().then((document) => {
      wx.setClipboardData({ data: document });
      wx.showToast({ title: "已复制个人数据 JSON", icon: "none" });
    });
  },
});
