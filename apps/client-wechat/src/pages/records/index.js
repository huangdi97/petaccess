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
const DRAFT_STATE_LABELS = {
  SAVED_LOCAL: "已存在本机",
  EXPORTED: "已导出",
  draft: "草稿",
  exported: "已导出",
};
const TERMS_VERSION = "2026-12-07";
const labelOf = (map, value, fallback) => (value ? (map[value] ?? value) : fallback);

function toast(title) {
  wx.showToast({ title, icon: "none" });
}
function newItem(key = "presence") {
  const f = core.fact(core.randomId(), key);
  if (key === "presence") f.origin = "亲眼看到";
  return f;
}
Page({
  data: {
    step: 1,
    intent: "",
    intents: [
      { kind: "presence", label: "看到动物", hint: "描述看到的动物、所在区域和行为", icon: "宠" },
      { kind: "staff", label: "工作人员回应", hint: "只写亲耳听到或亲眼看到的处理", icon: "员" },
      { kind: "sign", label: "告示与规则变化", hint: "记录新告示、准入条件或变更", icon: "规" },
      {
        kind: "experience",
        label: "亲身经历",
        hint: "你自己被允许、被拒绝或需满足条件",
        icon: "历",
      },
      { kind: "check", label: "核对原告示", hint: "对照现场告示与页面是否一致", icon: "核" },
      { kind: "difference", label: "与页面不一致", hint: "现场执行与页面写法有差异", icon: "异" },
      { kind: "facility", label: "设施与通道", hint: "饮水点、专用电梯或通道", icon: "设" },
      { kind: "correction", label: "纠正场所信息", hint: "名称、地址或区域有误", icon: "疑" },
      { kind: "new", label: "新增场所", hint: "这里还没收录", icon: "新" },
      {
        kind: "dispute",
        label: "异议与隐私反馈",
        hint: "内容涉及我、位置错挂或请求复核",
        icon: "议",
      },
    ],
    banner: null,
    v: null,
    placeId: "",
    places: [],
    placeIndex: -1,
    items: [],
    periods: core.periods,
    origins: core.origins,
    animals: core.seenAnimals,
    kinds: core.visitKinds,
    leads: [],
    saving: false,
    allow: false,
    records: [],
    observations: [],
    drafts: [],
    paste: "",
  },
  onLoad() {},
  async onShow() {
    await getApp().globalData.ready;
    const s = core.getState(),
      requested = getApp().globalData.recordTarget;
    if (!this.data.v || this.data.v.city !== s.cityId || requested) {
      if (requested) delete getApp().globalData.recordTarget;
      await this.init(
        requested || { place: s.bundle?.place.place_id, zone: s.zoneId },
        requested ? 2 : 1,
      );
    }
    this.render();
  },
  async init(target = {}, step = 1) {
    const s = core.getState(),
      city = s.cityId;
    this.city = await core.getRuntimeOrNull().publicRepository.loadCity(city);
    const places = this.city.places.map((p) => ({ id: p.place_id, name: p.display_name }));
    places.push({ id: "", name: "未收录或待匹配" });
    const v = core.newVisit(core.randomId(), city, s.manifest.dataset_version);
    v.place = places.find((p) => p.id === target.place)?.id || "";
    const f = newItem(target.kind || "presence");
    f.zone =
      this.city.zones.find((z) => z.place_id === v.place && z.zone_id === target.zone)?.zone_id ||
      "";
    f.target = target.target || "";
    v.facts.push(f);
    this.setData({ places, leads: city === "shenzhen" ? core.leads : [] });
    this.apply(v, step);
  },
  apply(v, step = 1) {
    const zones = [
      { zone_id: "", display_name: "不确定或另填" },
      ...this.city.zones.filter((z) => z.place_id === v.place),
    ];
    const rules = this.city.rules
      .filter((r) => r.place_id === v.place)
      .map((r) => ({
        id: r.id,
        name:
          (zones.find((z) => z.zone_id === r.zone_id)?.display_name || "全场") +
          " · " +
          r.id.slice(-6),
      }));
    const items = v.facts.map((f) => ({
      ...f,
      label: core.labelOfKind(f.kind),
      answerOptions: core.visitKinds.find((k) => k.key === f.kind).choices,
      zoneLabel: zones.find((z) => z.zone_id === f.zone)?.display_name || "未指定",
      privateOnly: core.privateOnly(f),
    }));
    const placeIndex = this.data.places.findIndex((p) => p.id === v.place);
    this.setData({
      v,
      items,
      placeIndex,
      placeId: v.place,
      placeName: v.place ? this.data.places[placeIndex]?.name : v.name,
      zones,
      rules,
      step,
      allow: false,
      month: v.date.slice(0, 7),
    });
  },
  onPlaceChange(event) {
    const v = this.data.v;
    v.place = this.data.places[+event.detail.value].id;
    v.facts = [newItem(v.place ? "presence" : "new")];
    v.name = "";
    this.apply(v, this.data.step);
  },
  chooseLead(e) {
    const l = this.data.leads[+e.detail.value],
      v = this.data.v;
    v.name = l.name + " · " + l.site;
    v.place = "";
    v.facts = [{ ...newItem("new"), answer: "餐厅", source: l.url, origin: "公开公告" }];
    this.apply(v, this.data.step);
  },
  copyPlace() {
    wx.setClipboardData({
      data: "深圳 " + this.data.placeName,
      success: () => toast("已复制，可到地图应用搜索"),
    });
  },
  change(e) {
    const v = this.data.v,
      { field, index, list } = e.currentTarget.dataset;
    const f = v.facts[+index];
    let val = e.detail.value;
    if (list)
      val = list === "choices" ? this.data.items[index].answerOptions[+val] : this.data[list][+val];
    if (field === "kind") v.facts[index] = { ...newItem(val.key), zone: f.zone, area: f.area };
    else if (field === "zone") {
      f.zone = val.zone_id;
      f.area = "";
    } else if (field === "target") f.target = val.id;
    else if (field === "date") v.date = val.length === 7 ? val + "-01" : val;
    else (f || v)[field] = val;
    this.apply(v, this.data.step);
  },
  append() {
    const v = this.data.v;
    if (v.facts.length < 12) {
      v.facts.push(newItem());
      this.apply(v, this.data.step);
    }
  },
  remove(e) {
    const v = this.data.v;
    v.facts.splice(+e.currentTarget.dataset.index, 1);
    this.apply(v, this.data.step);
  },
  chooseIntent(e) {
    const kind = e.currentTarget.dataset.kind;
    if (kind) this.setData({ intent: kind });
  },
  beginIntent() {
    const kind = this.data.intent;
    if (!kind) {
      toast("请先选择你刚刚发现了什么");
      return;
    }
    const v = this.data.v;
    const old = v.facts[0] || newItem(kind);
    v.facts[0] = { ...newItem(kind), zone: old.zone, area: old.area };
    this.apply(v, 2);
  },
  nextStep() {
    if (this.data.step <= 2) {
      this.setData({ step: 3, allow: false });
      return;
    }
    const issue = core.issue(this.data.v, true);
    if (issue) {
      toast(issue);
      return;
    }
    this.setData({ step: 4, allow: false });
  },
  prevStep() {
    const step = Math.max(1, this.data.step - 1);
    this.setData(step === 1 ? { step, intent: "", allow: false } : { step, allow: false });
  },
  permit(e) {
    this.setData({ allow: e.detail.value });
  },
  async saveVisit() {
    const draft = core.draftFor(this.data.v);
    await this.persist(draft);
    this.render();
  },
  async persist(draft) {
    const store = core.getRuntimeOrNull().personal;
    await store.saveDraft(draft);
    core.getState().drafts = await store.listDrafts();
  },
  async saveLocal() {
    try {
      await this.saveVisit();
      toast("已存本机");
      await this.init();
    } catch {
      toast("保存失败，请检查本机空间");
    }
  },
  async deliver() {
    if (this.data.saving) return;
    this.setData({ saving: true });
    try {
      const { confirm } = await wx.showModal({
        title: "确认送审范围",
        content:
          "我授权维护者核查所选内容并保留到撤回，已去除他人身份信息。" +
          (this.data.allow ? "允许展示脱敏现场或设施摘要。" : "不公开。") +
          "转交后撤回需联系收件人。复制到系统剪贴板后请尽快清理。条款 2026-12-15。",
        confirmText: "同意复制",
      });
      if (!confirm) return;
      const packet = core.packageVisit(this.data.v, this.data.allow);
      await this.saveVisit();
      await new Promise((resolve, reject) =>
        wx.setClipboardData({ data: JSON.stringify(packet), success: resolve, fail: reject }),
      );
      toast("已复制，未送达");
      await this.init();
    } catch {
      toast("未完成，请检查草稿后重试");
    } finally {
      this.setData({ saving: false });
    }
  },
  async edit(e) {
    const d = this.find(e),
      v = JSON.parse(JSON.stringify(d.visit));
    if (v.city !== core.getState().cityId) {
      toast("请先切换到原城市");
      return;
    }
    v.revision++;
    this.apply(v, 3);
    wx.pageScrollTo({ scrollTop: 0 });
  },
  find(e) {
    return core.getState().drafts.find((d) => d.id === e.currentTarget.dataset.id);
  },
  onPaste(e) {
    this.setData({ paste: e.detail.value });
  },
  async importReceipt(e) {
    try {
      const d = this.find(e),
        r = core.readReceipt(this.data.paste, d.visit);
      await this.persist({ ...d, fields: { ...d.fields, receipt: JSON.stringify(r) } });
      this.setData({ paste: "" });
      this.render();
      toast("已导入，未验真");
    } catch {
      toast("请核对回执编号和版本");
    }
  },
  async requestWithdrawal(e) {
    const d = this.find(e);
    const { confirm } = await wx.showModal({
      title: "向维护者申请撤回",
      content: "复制申请并发给收件人，由对方核验。删除本机副本不会撤回。",
    });
    if (confirm)
      wx.setClipboardData({
        data: "请核实并撤回记录 " + d.id + " 第 " + d.visit.revision + " 版",
        success: () => toast("申请已复制，需转交"),
      });
  },
  render() {
    const state = core.getState();
    const records = state.drafts
      .filter((d) => d.visit)
      .map((d) => {
        const v = d.visit;
        let receipt = "";
        try {
          if (d.fields.receipt)
            receipt = core
              .readReceipt(d.fields.receipt, v)
              .items.map(
                (i) => core.labelOfKind(i.kind) + " · " + core.outcome[i.status] + " " + i.reason,
              )
              .join(" / ");
        } catch {
          receipt = "回执待核对";
        }
        return {
          id: d.id,
          receipt,
          place: state.placeNames[v.place] || v.name || v.place,
          date: v.period === core.periods[6] ? v.date.slice(0, 7) : v.date,
          revision: v.revision,
          summary: v.facts.map((f) => core.labelOfKind(f.kind) + " " + f.answer).join(" / "),
        };
      });
    this.setData({
      records,
      banner: state.banner,
      observations: state.observations.map((item) => ({
        id: item.id,
        text: `${labelOf(FACT_TYPE_LABELS, item.fact_type, "类型未填")} · ${item.observed_at.slice(0, 10)}`,
        note: item.note || "",
        place: state.placeNames[item.place_id] ?? "未关联场所",
      })),
      drafts: state.drafts
        .filter((d) => !d.visit)
        .map((draft) => ({
          id: draft.id,
          text: `${labelOf(DRAFT_KIND_LABELS, draft.kind, "类别未填")} · ${labelOf(DRAFT_STATE_LABELS, draft.state, "状态未记录")}`,
          place: state.placeNames[draft.place_id] ?? "未关联场所",
        })),
    });
  },

  async exportPackage(event) {
    const observationId = event.currentTarget.dataset.id;
    const { confirm } = await wx.showModal({
      title: "确认贡献条款",
      content:
        "我确认这是本人亲历，授权维护者审核并展示已脱敏的内容，不含第三人隐私或无权使用的资料。可向维护者撤回授权。复制仅生成提交包，尚未送达。条款版本 " +
        TERMS_VERSION,
      confirmText: "同意复制",
    });
    if (!confirm) return;
    try {
      const document = await core.exportObservationPackage(observationId, {
        version: TERMS_VERSION,
        accepted_at: new Date().toISOString(),
      });
      wx.setClipboardData({
        data: document,
        success: () => wx.showToast({ title: "提交包已复制，请交给维护者", icon: "none" }),
      });
    } catch (error) {
      wx.showToast({ title: `导出失败：${error.message ?? error}`, icon: "none" });
    }
  },

  removeObservation(event) {
    core.deleteObservation(event.currentTarget.dataset.id).then(() => this.render());
  },

  async exportDraft(event) {
    const { confirm } = await wx.showModal({
      title: "确认授权",
      content: "授权人工核查并展示脱敏内容。只复制文件，尚未送达。条款 " + TERMS_VERSION,
    });
    if (!confirm) return;
    try {
      const data = await core.exportContributionDocument(event.currentTarget.dataset.id, {
        version: TERMS_VERSION,
        accepted_at: new Date().toISOString(),
      });
      wx.setClipboardData({
        data,
        success: () => {
          this.render();
          toast("已复制，未送达");
        },
        fail: () => toast("复制失败"),
      });
    } catch {
      toast("导出失败");
    }
  },
  removeDraft(event) {
    core.deleteDraft(event.currentTarget.dataset.id).then(() => this.render());
  },
});
