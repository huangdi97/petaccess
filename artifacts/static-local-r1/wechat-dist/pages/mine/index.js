const core = require("../../shared/core.js");

Page({
  data: {
    banner: null,
    favorites: [],
    role: "browse_public_facts",
    storageKind: "",
    pets: 0,
    observations: 0,
    drafts: 0,
  },

  onShow() {
    const state = core.getState();
    this.setData({
      banner: state.banner,
      role: state.queryRole,
      storageKind: state.storageKind,
      pets: state.pets.length,
      observations: state.observations.length,
      drafts: state.drafts.length,
      favorites: state.favorites.map((favorite) => ({
        id: favorite.place_id,
        label: favorite.place_id.slice(0, 8),
        city: favorite.city_id,
      })),
    });
  },

  openPets() {
    wx.navigateTo({ url: "/pages/pets/index" });
  },

  toggleRole() {
    core
      .setQueryRole(this.data.role === "with_animal" ? "browse_public_facts" : "with_animal")
      .then(() => this.onShow());
  },

  openPlace(event) {
    wx.navigateTo({ url: `/pages/place/index?place_id=${event.currentTarget.dataset.id}` });
  },

  goData() {
    wx.navigateTo({ url: "/pages/data/index" });
  },
  goAbout() {
    wx.navigateTo({ url: "/pages/about/index" });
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
