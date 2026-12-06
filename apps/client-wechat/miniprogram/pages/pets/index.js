const core = require("../../shared/core.js");

const SPECIES = ["dog", "cat", "other"];
const ROLES = ["none", "in_training", "working", "unknown"];

Page({
  data: {
    banner: null,
    pets: [],
    activePetId: null,
    name: "",
    speciesIndex: 0,
    species: SPECIES,
    roleIndex: 0,
    roles: ROLES,
    weight: "",
    height: "",
    storageKind: "",
  },

  onShow() {
    const state = core.getState();
    this.setData({
      banner: state.banner,
      activePetId: state.activePetId,
      storageKind: state.storageKind,
      pets: state.pets.map((pet) => ({
        id: pet.id,
        name: pet.name,
        meta: `${pet.species} · ${pet.weight_kg || "?"}kg · 肩高 ${pet.shoulder_height_cm || "?"}cm · ${pet.service_role}`,
        active: pet.id === state.activePetId,
      })),
    });
  },

  onNameInput(event) {
    this.setData({ name: event.detail.value });
  },
  onWeightInput(event) {
    this.setData({ weight: event.detail.value });
  },
  onHeightInput(event) {
    this.setData({ height: event.detail.value });
  },
  onSpeciesChange(event) {
    this.setData({ speciesIndex: Number(event.detail.value) });
  },
  onRoleChange(event) {
    this.setData({ roleIndex: Number(event.detail.value) });
  },

  save() {
    if (!this.data.name.trim()) {
      wx.showToast({ title: "请填写名称", icon: "none" });
      return;
    }
    core
      .savePet({
        name: this.data.name.trim(),
        species: SPECIES[this.data.speciesIndex],
        service_role: ROLES[this.data.roleIndex],
        weight_kg: this.data.weight ? Number(this.data.weight) : null,
        shoulder_height_cm: this.data.height ? Number(this.data.height) : null,
      })
      .then(() => {
        this.setData({ name: "", weight: "", height: "" });
        this.onShow();
        wx.showToast({ title: "已保存（仅本设备）", icon: "none" });
      });
  },

  activate(event) {
    core.setActivePet(event.currentTarget.dataset.id).then(() => this.onShow());
  },

  remove(event) {
    core.deletePet(event.currentTarget.dataset.id).then(() => this.onShow());
  },
});
