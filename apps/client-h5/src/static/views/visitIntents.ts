/** Prototype step 1/4: the ten record types, in the prototype's own wording. */
export const visitIntents = [
  { kind: "presence", label: "看到动物", hint: "描述看到的动物、所在区域和行为", icon: "eye" },
  {
    kind: "staff",
    label: "工作人员回应",
    hint: "只写亲耳听到或亲眼看到的处理",
    icon: "user",
  },
  { kind: "sign", label: "告示与规则变化", hint: "记录新告示、准入条件或变更", icon: "document" },
  {
    kind: "experience",
    label: "亲身经历",
    hint: "你自己被允许、被拒绝或需满足条件",
    icon: "check-circle",
  },
  { kind: "check", label: "核对原告示", hint: "对照现场告示与页面是否一致", icon: "check" },
  { kind: "difference", label: "与页面不一致", hint: "现场执行与页面写法有差异", icon: "flag" },
  { kind: "facility", label: "设施与通道", hint: "饮水点、专用电梯或通道", icon: "location" },
  { kind: "correction", label: "纠正场所信息", hint: "名称、地址或区域有误", icon: "building" },
  { kind: "new", label: "新增场所", hint: "这里还没收录", icon: "plus" },
  {
    kind: "dispute",
    label: "异议与隐私反馈",
    hint: "内容涉及我、位置错挂或请求复核",
    icon: "shield",
  },
] as const;
