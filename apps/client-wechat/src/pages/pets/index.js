const core = require("../../shared/core.js");

const STORAGE_LABELS = {
  wx: "微信本机存储",
  "wx-storage": "微信本机存储",
  indexeddb: "浏览器本机数据库",
  localstorage: "浏览器本机存储",
  memory: "临时内存（关闭即失）",
};
const storageLabel = (kind) => (kind ? (STORAGE_LABELS[kind] ?? kind) : "未记录");

/**
 * The mini program keeps the same field set as the web profile: a rule can ask
 * about age, neutering, how the animal travels, vaccination, or gear, so a
 * profile that cannot answer those is only half a profile.
 */
const SPECIES = ["dog", "cat", "other"];
const ROLES = ["none", "in_training", "working", "unknown"];
const HANDLING = ["leash", "harness", "carrier", "free"];
const FRIENDLY = ["unknown", "friendly", "cautious"];
const NEUTERED = ["unknown", "yes", "no"];

const LABELS = {
  species: { dog: "犬", cat: "猫", other: "其他" },
  role: {
    none: "普通宠物",
    in_training: "服役犬（训练中）",
    working: "服役犬（工作中）",
    unknown: "不确定",
  },
  handling: { leash: "牵引绳", harness: "胸背带", carrier: "背包或推车", free: "无约束" },
  friendly: { unknown: "未填", friendly: "友好", cautious: "需谨慎" },
  neutered: { unknown: "未填", yes: "已绝育", no: "未绝育" },
};

const labelsFor = (codes, map) => codes.map((code) => map[code] ?? code);

Page({
  data: {
    banner: null,
    pets: [],
    activePetId: null,
    storageKind: "",
    name: "",
    weight: "",
    height: "",
    birthday: "",
    vaccination: "",
    vaccinationNote: "",
    gear: "",
    species: labelsFor(SPECIES, LABELS.species),
    speciesIndex: 0,
    roles: labelsFor(ROLES, LABELS.role),
    roleIndex: 0,
    handling: labelsFor(HANDLING, LABELS.handling),
    handlingIndex: 0,
    neutered: labelsFor(NEUTERED, LABELS.neutered),
    neuteredIndex: 0,
    friendly: labelsFor(FRIENDLY, LABELS.friendly),
    childIndex: 0,
    dogIndex: 0,
  },

  onShow() {
    const state = core.getState();
    this.setData({
      banner: state.banner,
      activePetId: state.activePetId,
      storageKind: storageLabel(state.storageKind),
      pets: state.pets.map((pet) => ({
        id: pet.id,
        name: pet.name,
        meta: [
          LABELS.species[pet.species] ?? pet.species,
          `${pet.weight_kg || "?"}kg`,
          `肩高 ${pet.shoulder_height_cm || "?"}cm`,
          LABELS.role[pet.service_role] ?? pet.service_role,
          pet.handling ? LABELS.handling[pet.handling] : "外出方式未填",
        ].join(" · "),
        extra: [
          pet.birthday ? `生日 ${pet.birthday}` : "生日未填",
          pet.neutered === true ? "已绝育" : pet.neutered === false ? "未绝育" : "绝育未填",
          pet.vaccination_valid_until ? `疫苗至 ${pet.vaccination_valid_until}` : "疫苗日期未填",
        ].join(" · "),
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
  onHandlingChange(event) {
    this.setData({ handlingIndex: Number(event.detail.value) });
  },
  onNeuteredChange(event) {
    this.setData({ neuteredIndex: Number(event.detail.value) });
  },
  onChildChange(event) {
    this.setData({ childIndex: Number(event.detail.value) });
  },
  onDogChange(event) {
    this.setData({ dogIndex: Number(event.detail.value) });
  },
  onBirthdayChange(event) {
    this.setData({ birthday: event.detail.value });
  },
  onVaccinationChange(event) {
    this.setData({ vaccination: event.detail.value });
  },
  onVaccinationNoteInput(event) {
    this.setData({ vaccinationNote: event.detail.value });
  },
  onGearInput(event) {
    this.setData({ gear: event.detail.value });
  },

  save() {
    if (!this.data.name.trim()) {
      wx.showToast({ title: "请填写名称", icon: "none" });
      return;
    }
    const neuteredCode = NEUTERED[this.data.neuteredIndex];
    core
      .savePet({
        name: this.data.name.trim(),
        species: SPECIES[this.data.speciesIndex],
        service_role: ROLES[this.data.roleIndex],
        weight_kg: this.data.weight ? Number(this.data.weight) : null,
        shoulder_height_cm: this.data.height ? Number(this.data.height) : null,
        birthday: this.data.birthday || null,
        neutered: neuteredCode === "unknown" ? null : neuteredCode === "yes",
        handling: HANDLING[this.data.handlingIndex],
        friendly_with_children: FRIENDLY[this.data.childIndex],
        friendly_with_dogs: FRIENDLY[this.data.dogIndex],
        vaccination_valid_until: this.data.vaccination || null,
        vaccination_note: this.data.vaccinationNote || null,
        gear: this.data.gear
          .split(/[、,，\s]+/)
          .map((item) => item.trim())
          .filter(Boolean),
      })
      .then(() => {
        this.setData({
          name: "",
          weight: "",
          height: "",
          birthday: "",
          vaccination: "",
          vaccinationNote: "",
          gear: "",
        });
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
