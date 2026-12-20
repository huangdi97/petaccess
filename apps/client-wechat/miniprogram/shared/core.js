"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);

// apps/client-wechat/src/core/index.ts
var index_exports = {};
__export(index_exports, {
  ACTION_LABELS: () => ACTION_LABELS,
  ACTION_LIST: () => ACTION_LIST,
  ANIMAL_SCOPE_LABELS: () => ANIMAL_SCOPE_LABELS,
  CATEGORY_LABELS: () => CATEGORY_LABELS,
  CATEGORY_LIST: () => CATEGORY_LIST,
  CONDITION_LABELS: () => CONDITION_LABELS,
  CONTRIBUTION_KIND_LIST: () => CONTRIBUTION_KIND_LIST,
  EFFECT_LABELS: () => EFFECT_LABELS,
  EMPTY_SUMMARY: () => EMPTY_SUMMARY,
  FACT_TYPE_LIST: () => FACT_TYPE_LIST,
  FIXTURE_BANNER: () => FIXTURE_BANNER,
  LIFECYCLE_LABELS: () => LIFECYCLE_LABELS,
  QUERY_ROLE_LIST: () => QUERY_ROLE_LIST,
  SERVICE_ROLE_LIST: () => SERVICE_ROLE_LIST,
  SPECIES_LIST: () => SPECIES_LIST,
  STATUS_LABELS: () => STATUS_LABELS,
  actionLabel: () => actionLabel,
  addDraft: () => addDraft,
  addObservation: () => addObservation,
  animalFromPet: () => animalFromPet,
  animalScopeLabel: () => animalScopeLabel,
  boot: () => boot,
  categoryLabel: () => categoryLabel,
  cityCovers: () => cityCovers,
  clearPersonalData: () => clearPersonalData,
  conditionTypeLabel: () => conditionTypeLabel,
  contributionKindLabel: () => contributionKindLabel,
  createDatasetSource: () => createDatasetSource,
  createStaticRuntime: () => createStaticRuntime,
  datasetInfo: () => datasetInfo,
  datasetWarnings: () => datasetWarnings,
  deleteDraft: () => deleteDraft,
  deleteObservation: () => deleteObservation,
  deletePet: () => deletePet,
  diningRows: () => diningRows,
  discoveryRows: () => discoveryRows,
  draftFor: () => draftFor,
  effectClass: () => effectClass,
  effectLabel: () => effectLabel,
  evaluatePlace: () => evaluatePlace,
  exportContributionDocument: () => exportContributionDocument,
  exportObservationPackage: () => exportObservationPackage,
  exportPersonalDocument: () => exportPersonalDocument,
  fact: () => fact,
  factTypeLabel: () => factTypeLabel,
  formatCondition: () => formatCondition,
  formatDate: () => formatDate,
  formatDateTime: () => formatDateTime,
  getRuntimeOrNull: () => getRuntimeOrNull,
  getState: () => getState,
  importPersonal: () => importPersonal,
  isFavorite: () => isFavorite2,
  isWatched: () => isWatched,
  issue: () => issue,
  labelOfKind: () => labelOfKind,
  leads: () => leads,
  lifecycleLabel: () => lifecycleLabel,
  loadPlaceBundle: () => loadPlaceBundle,
  newVisit: () => newVisit,
  openPlace: () => openPlace,
  optionIndex: () => optionIndex,
  origins: () => origins,
  outOfChina: () => outOfChina,
  outcome: () => outcome,
  packageVisit: () => packageVisit,
  periods: () => periods,
  placeholderFor: () => placeholderFor,
  privateOnly: () => privateOnly,
  queryAnimals: () => queryAnimals,
  queryRoleLabel: () => queryRoleLabel,
  randomId: () => randomId,
  readReceipt: () => readReceipt,
  recentRecords: () => recentRecords,
  recomputeAnswer: () => recomputeAnswer,
  savePet: () => savePet,
  search: () => search,
  searchCity: () => searchCity,
  searchReasonText: () => searchReasonText,
  seenAnimals: () => seenAnimals,
  selectCity: () => selectCity,
  serviceRoleLabel: () => serviceRoleLabel,
  setAction: () => setAction,
  setActivePet: () => setActivePet,
  setQueryAnimal: () => setQueryAnimal,
  setQueryRole: () => setQueryRole,
  setSearchArea: () => setSearchArea,
  setZone: () => setZone,
  speciesLabel: () => speciesLabel,
  statusLabel: () => statusLabel,
  summarizeRules: () => summarizeRules,
  toggleFavorite: () => toggleFavorite,
  toggleWatch: () => toggleWatch,
  visitKinds: () => visitKinds,
  wechatStorageFromGlobal: () => wechatStorageFromGlobal,
  wgs84ToGcj02: () => wgs84ToGcj02,
  zoneAnswers: () => zoneAnswers
});
module.exports = __toCommonJS(index_exports);

// packages/domain-core/src/types.ts
var RULE_ACTIONS = [
  "enter",
  "pass_through",
  "stay",
  "walk",
  "off_leash",
  "ground_contact",
  "ride_elevator",
  "ride_transport",
  "use_facility",
  "dine",
  "stay_overnight"
];

// packages/domain-core/src/time.ts
var ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/;
function parseWallClock(value) {
  if (value instanceof Date) {
    return fromParts(
      value.getUTCFullYear(),
      value.getUTCMonth() + 1,
      value.getUTCDate(),
      value.getUTCHours(),
      value.getUTCMinutes(),
      value.getUTCSeconds()
    );
  }
  const match = ISO_PATTERN.exec(value ?? "");
  if (!match) {
    throw new Error(`not an ISO-8601 timestamp: ${JSON.stringify(value)}`);
  }
  return fromParts(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    Number(match[4] ?? 0),
    Number(match[5] ?? 0),
    Number(match[6] ?? 0)
  );
}
function fromParts(year, month, day, hour, minute, second) {
  const days = daysSinceEpoch(year, month, day);
  const weekday = ((days + 3) % 7 + 7) % 7;
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    weekday,
    minutesOfDay: hour * 60 + minute,
    sortKey: year * 1e10 + month * 1e8 + day * 1e6 + hour * 1e4 + minute * 100 + second
  };
}
function daysSinceEpoch(year, month, day) {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const mp = (month + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}
function compareWallClock(a, b) {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  return parseWallClock(a).sortKey - parseWallClock(b).sortKey;
}
function nowIso(clock) {
  const date = clock ? clock() : /* @__PURE__ */ new Date();
  return new Date(Math.floor(date.getTime() / 1e3) * 1e3).toISOString().replace(/\.\d{3}Z$/, "Z");
}

// packages/domain-core/src/evaluator.ts
var NON_GOVERNING = /* @__PURE__ */ new Set(["superseded", "withdrawn", "archived"]);
var OBLIGATION_CONDITIONS = /* @__PURE__ */ new Set([
  "leash_required",
  "muzzle_required",
  "carrier_required",
  "stroller_required",
  "no_ground",
  "registration_required",
  "vaccination_required",
  "reservation_required",
  "advance_notice_required",
  "designated_entrance",
  "designated_elevator",
  "designated_route"
]);
var THRESHOLD_CONDITIONS = /* @__PURE__ */ new Set([
  "max_weight_kg",
  "min_weight_kg",
  "max_shoulder_height_cm",
  "max_count"
]);
var SERVICE_ROLES_WORKING = /* @__PURE__ */ new Set(["working", "in_training", "unknown"]);
function animalScopeMatches(rule, animal) {
  const role = animal.service_role ?? "none";
  if (rule.animal_scope === "service_dog") {
    return animal.species === "dog" && SERVICE_ROLES_WORKING.has(role);
  }
  if (role === "working" || role === "in_training") return false;
  if (rule.animal_scope === "ordinary_pet") {
    return animal.species === "dog" || animal.species === "cat" || animal.species === "other";
  }
  if (rule.animal_scope === "dog") return animal.species === "dog";
  if (rule.animal_scope === "cat") return animal.species === "cat";
  return true;
}
function ruleInScope(rule, ctx, now) {
  if (rule.status != null && NON_GOVERNING.has(rule.status)) return false;
  if (!animalScopeMatches(rule, ctx.animal)) return false;
  if (rule.action !== ctx.intended_action) return false;
  if (rule.zone_id != null && ctx.zone_id !== rule.zone_id) return false;
  if (rule.place_id != null && rule.place_id !== ctx.place_id) return false;
  if (rule.zone_id == null && rule.place_id == null) return false;
  if (rule.effective_from != null && compareWallClock(now, rule.effective_from) < 0) return false;
  if (rule.effective_to != null && compareWallClock(now, rule.effective_to) > 0) return false;
  return true;
}
function timeInWindows(nowIso2, windows) {
  if (!windows) return false;
  const list = Array.isArray(windows) ? windows : [windows];
  const now = parseWallClock(nowIso2);
  for (const raw of list) {
    if (raw == null || typeof raw !== "object") continue;
    const window = raw;
    if (window.days != null && !window.days.includes(now.weekday)) continue;
    const start = window.start;
    const end = window.end;
    if (!start || !end) continue;
    const s = parseHhMm(start);
    const e = parseHhMm(end);
    if (s == null || e == null) continue;
    if (s <= e) {
      if (s <= now.minutesOfDay && now.minutesOfDay < e) return true;
    } else if (now.minutesOfDay >= s || now.minutesOfDay < e) {
      return true;
    }
  }
  return false;
}
function parseHhMm(value) {
  const parts = value.split(":");
  if (parts.length < 2) return null;
  const hour = Number(parts[0]);
  const minute = Number(parts[1]);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
  return hour * 60 + minute;
}
function evalCondition(cond, ctx, now) {
  const animal = ctx.animal;
  const type = cond.condition_type;
  if (OBLIGATION_CONDITIONS.has(type)) {
    if (cond.value_flag === false) return [true, null];
    return [false, null];
  }
  if (THRESHOLD_CONDITIONS.has(type)) {
    const numeric = cond.value_numeric;
    if (numeric == null) return [true, null];
    if (type === "max_weight_kg") {
      if (animal.weight_kg == null) return [false, "weight_kg"];
      return [animal.weight_kg <= numeric, null];
    }
    if (type === "min_weight_kg") {
      if (animal.weight_kg == null) return [false, "weight_kg"];
      return [animal.weight_kg >= numeric, null];
    }
    if (type === "max_shoulder_height_cm") {
      if (animal.shoulder_height_cm == null) return [false, "shoulder_height_cm"];
      return [animal.shoulder_height_cm <= numeric, null];
    }
    if (type === "max_count") {
      if (animal.count == null) return [false, "count"];
      return [animal.count <= (numeric || 1), null];
    }
  }
  if (type === "time_windows") {
    return [timeInWindows(now, cond.value_json), null];
  }
  if (type === "date_windows") {
    return [timeInWindows(now, cond.value_json), null];
  }
  return [true, null];
}
function matchExceptions(rules, ctx, now, exceptions) {
  const byId = new Map(rules.map((rule) => [rule.id, rule]));
  const matched = /* @__PURE__ */ new Map();
  for (const exc of exceptions) {
    const base = byId.get(String(exc.rule_id));
    if (!base) continue;
    if (!exc.source_id) continue;
    if (String(exc.status ?? "current") !== "current") continue;
    if (exc.effective_from != null && compareWallClock(now, exc.effective_from) < 0) continue;
    if (exc.effective_to != null && compareWallClock(now, exc.effective_to) > 0) continue;
    if (!isKnownScope(String(exc.animal_scope))) continue;
    if (!animalScopeMatches({ animal_scope: exc.animal_scope }, ctx.animal)) {
      continue;
    }
    const prev = matched.get(base.id);
    if (prev != null && String(prev.effect) !== String(exc.effect)) {
      continue;
    }
    if (!matched.has(base.id)) matched.set(base.id, exc);
  }
  return matched;
}
function isKnownScope(value) {
  return value === "dog" || value === "cat" || value === "ordinary_pet" || value === "service_dog" || value === "other";
}
function applyExceptions(rules, matched) {
  const out = [];
  for (const rule of rules) {
    const exc = matched.get(rule.id);
    if (!exc) {
      out.push(rule);
      continue;
    }
    out.push({
      id: `exc:${exc.id ?? "?"}`,
      animal_scope: exc.animal_scope,
      action: rule.action,
      effect: exc.effect ?? "allowed",
      status: rule.status,
      zone_id: rule.zone_id,
      place_id: rule.place_id,
      effective_from: rule.effective_from,
      effective_to: rule.effective_to,
      source_id: String(exc.source_id)
    });
  }
  return out;
}
function resolveSpecificity(inScope, ctx) {
  const groups = /* @__PURE__ */ new Map();
  for (const rule of inScope) {
    const key = `${rule.animal_scope}\0${rule.action}`;
    const bucket = groups.get(key);
    if (bucket) bucket.push(rule);
    else groups.set(key, [rule]);
  }
  const resolved = [];
  for (const members of groups.values()) {
    const zoneRules = members.filter((rule) => rule.zone_id != null);
    if (ctx.zone_id != null && zoneRules.length > 0) resolved.push(...zoneRules);
    else resolved.push(...members);
  }
  return resolved;
}
function sourceRefs(rules) {
  return [
    ...new Set(rules.map((rule) => rule.source_id).filter((id) => Boolean(id)))
  ].sort();
}
function evaluate(ctx, rules, exceptions = []) {
  const now = ctx.date_time;
  const matchedExceptions = matchExceptions(rules, ctx, now, exceptions);
  const effectiveRules = matchedExceptions.size > 0 ? applyExceptions(rules, matchedExceptions) : rules;
  const inScope = effectiveRules.filter((rule) => ruleInScope(rule, ctx, now));
  if (inScope.length === 0) {
    return {
      status: "UNKNOWN",
      matched_rules: [],
      unmet_conditions: [],
      unknown_inputs: [],
      reason_codes: ["no_rule_in_scope"],
      source_refs: []
    };
  }
  const resolved = resolveSpecificity(inScope, ctx);
  const prohibited = resolved.filter((rule) => rule.effect === "prohibited");
  const allowed = resolved.filter((rule) => rule.effect === "allowed");
  const conditional = resolved.filter((rule) => rule.effect === "conditional");
  if (prohibited.length > 0 && allowed.length > 0) {
    return {
      status: "CONFLICT",
      matched_rules: [...prohibited.map((r) => r.id), ...allowed.map((r) => r.id)],
      unmet_conditions: [],
      unknown_inputs: [],
      reason_codes: ["conflicting_rules_allowed_vs_prohibited"],
      source_refs: sourceRefs(resolved)
    };
  }
  const refs = sourceRefs(resolved);
  const matchedIds = resolved.map((rule) => rule.id);
  if (prohibited.length > 0) {
    return {
      status: "RESTRICTED",
      matched_rules: matchedIds,
      unmet_conditions: [],
      unknown_inputs: [],
      reason_codes: ["explicit_prohibition"],
      source_refs: refs
    };
  }
  if (conditional.length > 0) {
    const unmet = [];
    const unknown = [];
    for (const rule of conditional) {
      for (const cond of rule.conditions ?? []) {
        const [satisfied, unknownKey] = evalCondition(cond, ctx, now);
        if (satisfied) continue;
        if (unknownKey != null) {
          unknown.push({ input: unknownKey, reason: `rule ${rule.id} requires ${unknownKey}` });
          continue;
        }
        unmet.push({ rule_id: rule.id, condition_type: cond.condition_type, kind: "obligation" });
      }
    }
    if (unknown.length > 0) {
      return {
        status: "UNKNOWN",
        matched_rules: matchedIds,
        unmet_conditions: unmet,
        unknown_inputs: unknown,
        reason_codes: ["missing_query_input"],
        source_refs: refs
      };
    }
    if (unmet.length > 0) {
      return {
        status: "CONDITIONAL",
        matched_rules: matchedIds,
        unmet_conditions: unmet,
        unknown_inputs: [],
        reason_codes: ["conditions_unmet"],
        source_refs: refs
      };
    }
    return {
      status: "MATCH",
      matched_rules: matchedIds,
      unmet_conditions: [],
      unknown_inputs: [],
      reason_codes: ["conditional_conditions_met"],
      source_refs: refs
    };
  }
  if (allowed.length > 0) {
    return {
      status: "MATCH",
      matched_rules: matchedIds,
      unmet_conditions: [],
      unknown_inputs: [],
      reason_codes: ["explicitly_allowed"],
      source_refs: refs
    };
  }
  return {
    status: "UNKNOWN",
    matched_rules: [],
    unmet_conditions: [],
    unknown_inputs: [],
    reason_codes: ["no_rule_in_scope"],
    source_refs: []
  };
}

// packages/domain-core/src/answer.ts
var ACCESS_ANSWER_VERSION = "access-answer/1-client";
var SOURCE_TYPE_SEMANTICS = {
  government_service: "\u653F\u5E9C\u5E73\u53F0\u8F6C\u8FF0\u56ED\u65B9\u53E3\u5F84"
};
var SOURCE_TYPE_PUBLIC_LABELS = {
  statute_or_regulation: "\u6CD5\u89C4",
  government_service: "\u653F\u5E9C\u670D\u52A1",
  official_operator_policy: "\u7BA1\u7406\u65B9\u53D1\u5E03",
  onsite_signage: "\u73B0\u573A\u6807\u8BC6",
  certified_verifier: "\u8BA4\u8BC1\u6838\u9A8C\u65B9",
  ordinary_user: "\u666E\u901A\u7528\u6237\u8D21\u732E",
  external_web_reference: "\u5916\u90E8\u7F51\u9875",
  imported_dataset: "\u5BFC\u5165\u6570\u636E"
};
var DIRECTNESS_PUBLIC_LABELS = {
  direct: "\u76F4\u63A5\u4F9D\u636E",
  secondary: "\u95F4\u63A5\u4F9D\u636E"
};
var FORBIDDEN_CLAIMS = [
  "\u5B98\u65B9\u5DF2\u786E\u8BA4",
  "\u5B98\u65B9\u786E\u8BA4",
  "\u8FD0\u8425\u65B9\u5DF2\u786E\u8BA4",
  "operator first-party verified",
  "first-party verified",
  "\u4E00\u624B\u6765\u6E90\u5DF2\u6838\u9A8C",
  "\u5DF2\u6838\u9A8C\u4E00\u624B\u6765\u6E90"
];
function firstPartyOperatorSourceExists(facts) {
  return facts.source_type === "official_operator_policy" && facts.directness === "direct";
}
function publicIssuer(sourceType, issuer) {
  if (sourceType === "ordinary_user") return "\u666E\u901A\u7528\u6237\u8D21\u732E\uFF08\u8EAB\u4EFD\u4E0D\u516C\u5F00\uFF09";
  return issuer;
}
function evidenceEntry(ruleId, facts) {
  if (!facts) {
    return {
      rule_id: ruleId,
      source_id: null,
      source_type: null,
      source_type_semantics: null,
      issuer: null,
      directness: null,
      issuer_verification: null,
      evidence_strength: null,
      source_url: null,
      first_party_operator_source_pending: true,
      provenance_statement: "\u8BE5\u89C4\u5219\u6CA1\u6709\u53EF\u8FFD\u6EAF\u6765\u6E90 \u2014\u2014 \u6765\u6E90\u7F3A\u5931\u672C\u8EAB\u5C31\u662F\u8981\u663E\u793A\u7684\u4E8B\u5B9E\u3002"
    };
  }
  const sourceType = facts.source_type ?? null;
  const pending = !firstPartyOperatorSourceExists(facts);
  const semantics = SOURCE_TYPE_SEMANTICS[sourceType ?? ""] ?? null;
  const issuer = publicIssuer(sourceType, facts.issuer ?? null);
  const sourceLabel = SOURCE_TYPE_PUBLIC_LABELS[sourceType ?? ""] ?? "\u6765\u6E90\u7C7B\u578B\u672A\u8BB0\u5F55";
  const parts = [];
  if (issuer) parts.push(`\u6765\u6E90\uFF1A${issuer}`);
  parts.push(`\u6765\u6E90\u7C7B\u578B\uFF1A${sourceLabel}`);
  if (semantics) parts.push(semantics);
  const directnessLabel = DIRECTNESS_PUBLIC_LABELS[facts.directness ?? ""];
  if (directnessLabel) parts.push(directnessLabel);
  if (pending) parts.push("\u5C1A\u672A\u53D6\u5F97\u8FD0\u8425\u65B9\u4E00\u624B\u6765\u6E90");
  return {
    rule_id: ruleId,
    source_id: facts.source_id ?? null,
    source_type: sourceType,
    source_type_semantics: semantics,
    issuer,
    directness: facts.directness ?? null,
    issuer_verification: facts.issuer_verification ?? null,
    evidence_strength: facts.evidence_strength ?? null,
    source_url: facts.source_url ?? null,
    first_party_operator_source_pending: pending,
    provenance_statement: parts.join("\uFF1B") + "\u3002"
  };
}
function scopeLevel(governing, zoneId) {
  if (governing.length === 0) return "none";
  const layers = new Set(governing.map((rule) => rule.rule_layer ?? null));
  if (layers.size === 1 && layers.has("LEGAL")) return "jurisdiction";
  if (zoneId && governing.every((rule) => rule.zone_id != null)) return "zone";
  if (governing.every((rule) => rule.zone_id == null)) return "place";
  return "mixed";
}
function normativeSummary(effect, placeName, zoneName, status) {
  const where = zoneName ? `${placeName}\xB7${zoneName}` : placeName;
  if (status === "CONFLICT") {
    return `${where}\uFF1A\u5DF2\u53D1\u5E03\u89C4\u5219\u4E4B\u95F4\u5B58\u5728\u76F4\u63A5\u51B2\u7A81\uFF0C\u5BA2\u6237\u7AEF\u4E0D\u4E88\u88C1\u5B9A \u2014\u2014 \u8BF7\u67E5\u770B\u6765\u6E90\u540E\u5224\u65AD\u3002`;
  }
  if (effect === "prohibited") return `${where}\uFF1A\u7981\u6B62\u3002`;
  if (effect === "allowed") return `${where}\uFF1A\u5141\u8BB8\u3002`;
  if (effect === "conditional") return `${where}\uFF1A\u6709\u6761\u4EF6\u5141\u8BB8 \u2014\u2014 \u6761\u4EF6\u89C1 condition_evaluation\u3002`;
  return `${where}\uFF1A\u89C4\u5219\u672A\u77E5\uFF08\u672A\u8986\u76D6\uFF09\uFF0C\u4E0D\u5F97\u636E\u6B64\u8BA4\u4E3A\u5141\u8BB8\u3002`;
}
function buildClientAnswer(input) {
  const { query, place, result, rules, now } = input;
  const zone = input.zone ?? null;
  const facts = input.rule_facts ?? {};
  const governingIds = result.matched_rules;
  const byId = new Map(rules.map((rule) => [rule.id, rule]));
  const governing = governingIds.map((id) => byId.get(id)).filter((rule) => rule != null);
  const effect = result.status === "MATCH" ? "allowed" : result.status === "RESTRICTED" ? "prohibited" : result.status === "CONDITIONAL" ? "conditional" : "unknown";
  const complianceState = result.status === "CONFLICT" ? "POTENTIAL_CONFLICT" : result.status === "UNKNOWN" ? "UNKNOWN" : "DETERMINED";
  const evidence = governingIds.map((id) => evidenceEntry(id, facts[id]));
  const pendings = evidence.map((entry) => entry.first_party_operator_source_pending);
  const missingInputs = result.unknown_inputs.map((item) => item.input);
  const conditions = [];
  for (const rule of governing) {
    for (const cond of rule.conditions ?? []) {
      conditions.push({
        rule_id: rule.id,
        condition_type: cond.condition_type,
        value: cond.value_json ?? cond.value_text ?? cond.value_numeric ?? cond.value_flag
      });
    }
  }
  const normativeEffects = [
    ...new Set(governing.map((r) => r.normative_effect).filter((v) => Boolean(v)))
  ].sort();
  const obligations = [];
  for (const rule of governing) {
    for (const obligation of rule.operator_obligations ?? []) {
      if (!obligations.includes(obligation)) obligations.push(obligation);
    }
  }
  const validUntils = governingIds.map((id) => facts[id]?.effective_to).filter((v) => Boolean(v));
  const validFroms = governingIds.map((id) => facts[id]?.effective_from).filter((v) => Boolean(v));
  const earliest = (values) => values.length === 0 ? null : values.reduce((a, b) => compareWallClock(a, b) <= 0 ? a : b);
  const zoneRequested = Boolean(query.zone_id);
  const level = scopeLevel(governing, zone?.id ?? null);
  const nextActions = buildNextActions(effect, missingInputs, level, zoneRequested, result.status);
  const answer = {
    query_context: query,
    normative_result: {
      effect,
      compliance_state: complianceState,
      status: result.status,
      summary: normativeSummary(effect, place.canonical_name, zone?.name ?? null, result.status),
      governing_rule_ids: governingIds,
      governing_layer: [
        ...new Set(governing.map((r) => r.rule_layer).filter((v) => Boolean(v)))
      ].sort(),
      mandatory_levels: [
        ...new Set(governing.map((r) => r.mandatory_level).filter((v) => Boolean(v)))
      ].sort()
    },
    condition_evaluation: {
      conditions,
      unmet: result.unmet_conditions,
      missing_inputs: missingInputs,
      pending_exceptions: []
    },
    scope_summary: {
      place,
      zone,
      zone_requested: zoneRequested,
      scope_level: level,
      zone_scoped_rule_count: governing.filter((rule) => rule.zone_id != null).length,
      animal_scope_requested: query.animal ?? null,
      declared_role: query.declared_role ?? null
    },
    evidence_state: {
      rules: evidence,
      first_party_operator_source_pending: pendings.length > 0 ? pendings.some(Boolean) : true,
      first_party_operator_source_count: pendings.filter((pending) => !pending).length,
      weakest_directness: weakest(evidence.map((entry) => entry.directness)),
      acceptance_required: evidence.some(
        (entry) => entry.evidence_strength === "search_snippet" || entry.evidence_strength === "social_lead"
      )
    },
    conflict_state: {
      has_conflict: result.status === "CONFLICT",
      unresolved_conflicts: result.status === "CONFLICT" && governingIds.length > 1 ? [governingIds] : [],
      suppressed: []
    },
    rights_information: {
      normative_effects: normativeEffects,
      operator_obligations: obligations,
      facilitation_required: normativeEffects.includes("facilitation_required"),
      holder_scopes: [
        ...new Set(governing.map((r) => r.holder_scope).filter((v) => Boolean(v)))
      ].sort()
    },
    matched_rule_versions: governing.map((rule) => ({
      rule_id: rule.id,
      rule_layer: rule.rule_layer ?? null,
      mandatory_level: rule.mandatory_level ?? null,
      zone_id: rule.zone_id ?? null,
      source_scope_exact: rule.source_scope_exact ?? null,
      subject_scope_normalized: rule.subject_scope_normalized ?? null,
      normalization_type: rule.normalization_type ?? null,
      normative_effect: rule.normative_effect ?? null,
      effective_from: facts[rule.id]?.effective_from ?? rule.effective_from ?? null,
      effective_to: facts[rule.id]?.effective_to ?? rule.effective_to ?? null,
      supersedes_rule_id: facts[rule.id]?.supersedes_rule_id ?? rule.supersedes_rule_id ?? null
    })),
    explanation_items: buildWhySteps(query, place, zone, governing, result, evidence),
    next_actions: nextActions,
    evaluated_at: now,
    valid_from: earliest(validFroms),
    valid_until: earliest(validUntils),
    evaluation_version: ACCESS_ANSWER_VERSION,
    dataset_version: input.dataset?.dataset_version ?? null,
    dataset_published_at: input.dataset?.published_at ?? null,
    offline_evaluable: true
  };
  assertNoUnbackedFirstPartyClaim(answer);
  return answer;
}
function weakest(directness) {
  const order = { direct: 0, secondary: 1, tertiary: 2 };
  const known = directness.filter((value) => value != null && value in order);
  if (known.length === 0) return null;
  return known.reduce((worst, value) => order[value] > order[worst] ? value : worst);
}
function buildNextActions(effect, missingInputs, level, zoneRequested, status) {
  const actions = [];
  if (missingInputs.length > 0) {
    actions.push(`\u8865\u5145 ${missingInputs.join("\u3001")} \u540E\u53EF\u5F97\u5230\u66F4\u786E\u5B9A\u7684\u7ED3\u8BBA\u3002`);
  }
  if (status === "CONFLICT") {
    actions.push("\u5DF2\u53D1\u5E03\u89C4\u5219\u76F8\u4E92\u51B2\u7A81 \u2014\u2014 \u8FD9\u662F\u9700\u8981\u4EBA\u5DE5\u88C1\u51B3\u7684\u6570\u636E\u95EE\u9898\uFF0C\u8BF7\u4E0D\u8981\u628A\u4EFB\u4E00\u6761\u8BFB\u6210\u7ED3\u8BBA\u3002");
  }
  if (effect === "unknown") {
    actions.push("\u5F53\u524D\u6CA1\u6709\u5DF2\u53D1\u5E03\u89C4\u5219\u8986\u76D6\u8FD9\u6B21\u67E5\u8BE2 \u2014\u2014 \u672A\u77E5\u4E0D\u7B49\u4E8E\u5141\u8BB8\u3002");
    if (!zoneRequested) {
      actions.push(
        "\u8BE5\u573A\u6240\u7684\u89C4\u5219\u53EF\u80FD\u843D\u5728\u5177\u4F53\u533A\u57DF\u4E0A\u3002\u6307\u5B9A\u533A\u57DF\u540E\u91CD\u65B0\u6C42\u503C\uFF0C\u4E0D\u8981\u628A\u573A\u6240\u6574\u4F53\u8BFB\u6210\u4EFB\u4F55\u4E00\u4E2A\u7ED3\u8BBA\u3002"
      );
    } else if (level === "none") {
      actions.push("\u53EF\u4EE5\u73B0\u573A\u62CD\u6444\u89C4\u5219\u724C\u63D0\u4EA4\u6838\u9A8C\u3002");
    }
  }
  if (effect === "conditional") actions.push("\u7ED3\u8BBA\u9644\u6709\u6761\u4EF6\uFF0C\u8FDB\u5165\u524D\u8BF7\u9010\u6761\u786E\u8BA4\u3002");
  return actions;
}
function buildWhySteps(query, place, zone, governing, result, evidence) {
  const animal = query.animal;
  const animalParts = [
    animal.species === "dog" ? "\u72AC" : animal.species === "cat" ? "\u732B" : "\u5176\u4ED6\u52A8\u7269"
  ];
  if (animal.service_role === "working" || animal.service_role === "in_training")
    animalParts.push("\u670D\u52A1\u72AC\u8EAB\u4EFD");
  if (animal.weight_kg != null) animalParts.push(`${animal.weight_kg}kg`);
  if (animal.shoulder_height_cm != null) animalParts.push(`\u80A9\u9AD8 ${animal.shoulder_height_cm}cm`);
  const steps = [
    { key: "animal", title: "\u5F53\u524D\u52A8\u7269", detail: animalParts.join(" \xB7 ") },
    { key: "action", title: "\u5F53\u524D\u884C\u4E3A", detail: query.intended_action },
    {
      key: "space",
      title: "\u5F53\u524D\u7A7A\u95F4",
      detail: zone ? `${place.canonical_name} \xB7 ${zone.name}` : place.canonical_name
    }
  ];
  steps.push({
    key: "rules",
    title: "\u9002\u7528\u89C4\u5219",
    detail: governing.length === 0 ? "\u6CA1\u6709\u5DF2\u53D1\u5E03\u89C4\u5219\u8986\u76D6\u8FD9\u6B21\u67E5\u8BE2\u3002" : governing.map(
      (rule) => `${rule.id}\uFF08${rule.effect}${rule.mandatory_level ? ` \xB7 ${rule.mandatory_level}` : ""}\uFF09`
    ).join("\uFF1B")
  });
  const unmet = result.unmet_conditions;
  steps.push({
    key: "conditions",
    title: "\u6761\u4EF6\u5339\u914D",
    detail: unmet.length === 0 ? "\u6CA1\u6709\u672A\u6EE1\u8DB3\u7684\u9644\u52A0\u6761\u4EF6\u3002" : unmet.map((item) => `${item.condition_type}\uFF08${item.kind}\uFF09`).join("\uFF1B")
  });
  steps.push({
    key: "unknown",
    title: "\u672A\u77E5\u4E8B\u9879",
    detail: result.unknown_inputs.length === 0 ? "\u672C\u6B21\u67E5\u8BE2\u6CA1\u6709\u7F3A\u5931\u8F93\u5165\u3002" : result.unknown_inputs.map((item) => `${item.input}\uFF1A${item.reason}`).join("\uFF1B")
  });
  steps.push({
    key: "sources",
    title: "\u6765\u6E90",
    detail: evidence.length === 0 ? "\u65E0\u9002\u7528\u6765\u6E90\u3002" : evidence.map((entry) => `${entry.rule_id} \u2190 ${entry.provenance_statement}`).join(" ")
  });
  return steps;
}
function assertNoUnbackedFirstPartyClaim(answer) {
  if (answer.evidence_state.first_party_operator_source_count > 0) return;
  const blob = JSON.stringify(answer);
  const hits = FORBIDDEN_CLAIMS.filter((claim) => blob.includes(claim));
  if (hits.length > 0) {
    throw new Error(
      `AccessAnswer \u5728\u65E0\u4E00\u624B\u8FD0\u8425\u65B9\u6765\u6E90\u65F6\u542B\u8D8A\u6743\u8868\u8FF0 ${hits.join(", ")} \u2014\u2014 \u4E0D\u5F97\u628A\u300C\u653F\u5E9C\u5E73\u53F0\u8F6C\u8FF0\u300D\u8BFB\u6210\u300C\u5B98\u65B9\u5DF2\u786E\u8BA4\u300D\u3002`
    );
  }
}

// packages/domain-core/src/dining.ts
var meaning = {
  UNKNOWN: "\u5F85\u786E\u8BA4",
  MATCH: "\u5141\u8BB8",
  CONDITIONAL: "\u6709\u6761\u4EF6",
  RESTRICTED: "\u660E\u786E\u7981\u6B62",
  CONFLICT: "\u89C4\u5219\u51B2\u7A81"
};
function diningGuide(animal, place, zones, rules, date) {
  if (!animal) return [];
  const rows = zones.length ? zones : [{ zone_id: null, display_name: "\u573A\u6240\u901A\u7528" }];
  return rows.map((z) => {
    const check = (action) => evaluate(
      { place_id: place, animal, date_time: date, zone_id: z.zone_id, intended_action: action },
      rules
    ).status;
    const enter = check("enter"), pass = check("pass_through"), stay = check("stay"), dine = check("dine");
    const obstacle = enter === "RESTRICTED" || pass === "RESTRICTED";
    return {
      id: z.zone_id || place,
      name: z.display_name,
      enter,
      pass,
      stay,
      dine,
      obstacle,
      description: "\u8FDB\u5165" + meaning[enter] + " \xB7 \u901A\u8FC7" + meaning[pass] + " \xB7 \u505C\u7559" + meaning[stay] + " \xB7 \u968F\u884C\u7528\u9910" + meaning[dine],
      caution: obstacle ? "\u82E5\u6B64\u5904\u662F\u5FC5\u7ECF\u533A\u57DF\uFF0C\u8BF7\u5148\u6838\u5B9E\u66FF\u4EE3\u5165\u53E3\u3002" : ""
    };
  });
}

// packages/static-data/src/types.ts
var CATEGORIES = [
  "restaurant",
  "mall",
  "park",
  "transit",
  "culture",
  "grocery",
  "hotel",
  "other"
];

// packages/static-data/src/search.ts
function normalizeText(value) {
  return (value ?? "").normalize("NFKC").toLowerCase().replace(/[\s\u3000]+/g, "").replace(/[.,，。、·・:：;；!！?？'"“”‘’()（）\[\]【】{}<>《》\-_/\\|+*&^%$#@~`]/g, "");
}
function distanceMeters(a, b) {
  const radius = 6371e3;
  const toRad = (degrees) => degrees * Math.PI / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * radius * Math.asin(Math.min(1, Math.sqrt(h))));
}
function searchPlaces(input) {
  const text = normalizeText(input.text ?? "");
  const filters = input.filters ?? {};
  const placesById = new Map(input.places.map((place) => [place.place_id, place]));
  const candidates = input.index.entries.filter((entry) => {
    if (filters.cityId && entry.city_id !== filters.cityId) return false;
    if (filters.category && entry.category !== filters.category) return false;
    if (filters.administrativeAreaId && entry.administrative_area_id !== filters.administrativeAreaId)
      return false;
    if (filters.hasRules && input.placeIdsWithRules && !input.placeIdsWithRules.has(entry.place_id))
      return false;
    return true;
  });
  if (input.places.length === 0) return { hits: [], reason: "city_not_loaded" };
  if (text.length === 0) {
    const hits2 = candidates.slice().sort((a, b) => a.name.localeCompare(b.name, "zh-Hans-CN")).map((entry) => ({
      place_id: entry.place_id,
      score: 0,
      matched_on: "partial",
      distance_m: null
    }));
    return { hits: hits2, reason: hits2.length > 0 ? "ok" : "city_not_loaded" };
  }
  const hits = [];
  for (const entry of candidates) {
    const place = placesById.get(entry.place_id);
    if (!place) continue;
    let score = 0;
    let matchedOn = "partial";
    const aliasTerms = (place.aliases ?? []).map(normalizeText);
    if (entry.name === text) {
      score = 1e3;
      matchedOn = "name";
    } else if (aliasTerms.includes(text)) {
      score = 900;
      matchedOn = "alias";
    } else if (entry.brand_name === text) {
      score = 800;
      matchedOn = "brand";
    } else if (entry.name.startsWith(text)) {
      score = 700;
      matchedOn = "name";
    } else if (entry.name.includes(text) || aliasTerms.some((alias) => alias.includes(text))) {
      score = 600;
      matchedOn = "alias";
    } else if ((entry.brand_name ?? "").length > 0 && (entry.brand_name ?? "").includes(text)) {
      score = 500;
      matchedOn = "brand";
    } else if (normalizeText(place.administrative_area_name ?? "").includes(text)) {
      score = 400;
      matchedOn = "area";
    } else if (normalizeText(place.category).includes(text)) {
      score = 300;
      matchedOn = "category";
    } else if (normalizeText(place.address ?? "").includes(text)) {
      score = 250;
      matchedOn = "address";
    } else if (entry.terms.some((term) => term.includes(text))) {
      score = 200;
      matchedOn = "partial";
    } else {
      continue;
    }
    if (filters.cityId && place.city_id === filters.cityId) score += 20;
    if (filters.administrativeAreaId && place.administrative_area_id === filters.administrativeAreaId)
      score += 10;
    const distance = input.near && place.location ? distanceMeters(input.near, place.location) : null;
    if (distance != null) score += Math.max(0, 5 - Math.min(5, Math.floor(distance / 1e3)));
    hits.push({ place_id: entry.place_id, score, matched_on: matchedOn, distance_m: distance });
  }
  hits.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.distance_m != null && b.distance_m != null && a.distance_m !== b.distance_m) {
      return a.distance_m - b.distance_m;
    }
    return a.place_id.localeCompare(b.place_id);
  });
  return { hits, reason: hits.length > 0 ? "ok" : "no_match" };
}

// packages/static-data/src/repository.ts
var _source, _manifest, _cities, _StaticPublicRepository_instances, cityOf_fn, forPlace_fn;
var StaticPublicRepository = class {
  constructor(source) {
    __privateAdd(this, _StaticPublicRepository_instances);
    __privateAdd(this, _source);
    __privateAdd(this, _manifest, null);
    __privateAdd(this, _cities, /* @__PURE__ */ new Map());
    __privateSet(this, _source, source);
  }
  async getManifest() {
    if (!__privateGet(this, _manifest)) __privateSet(this, _manifest, await __privateGet(this, _source).readManifest());
    return __privateGet(this, _manifest);
  }
  async listCities() {
    return (await this.getManifest()).supported_cities;
  }
  async loadCity(cityId) {
    const cached = __privateGet(this, _cities).get(cityId);
    if (cached) return cached;
    const manifest = await this.getManifest();
    if (!manifest.supported_cities.some((city) => city.city_id === cityId)) return null;
    const dataset = await __privateGet(this, _source).readCity(cityId);
    if (dataset.city_id !== cityId) {
      throw new Error(`dataset city mismatch: asked ${cityId}, got ${dataset.city_id}`);
    }
    __privateGet(this, _cities).set(cityId, dataset);
    return dataset;
  }
  async listPlaces(cityId) {
    return __privateMethod(this, _StaticPublicRepository_instances, cityOf_fn).call(this, cityId, (city) => city.places);
  }
  async search(query) {
    const cityId = query.cityId ?? null;
    if (!cityId) {
      return { hits: [], reason: "city_not_loaded" };
    }
    const city = await this.loadCity(cityId);
    if (!city) return { hits: [], reason: "city_not_loaded" };
    const filters = {
      cityId,
      category: query.category ?? null,
      administrativeAreaId: query.administrativeAreaId ?? null,
      hasRules: query.hasRules ?? null
    };
    return searchPlaces({
      index: city.search_index,
      places: city.places,
      text: query.text,
      filters,
      near: query.near ?? null,
      placeIdsWithRules: new Set(city.rules.map((rule) => rule.place_id))
    });
  }
  /** Undefined city for a place id: the caller passes the city it browsed. */
  async findPlace(placeId) {
    const manifest = await this.getManifest();
    for (const summary of manifest.supported_cities) {
      const city = await this.loadCity(summary.city_id);
      const place = city?.places.find((candidate) => candidate.place_id === placeId);
      if (place && city) return { place, city };
    }
    return null;
  }
  async getPlace(id) {
    const found = await this.findPlace(id);
    return found?.place ?? null;
  }
  async getZones(placeId) {
    return __privateMethod(this, _StaticPublicRepository_instances, forPlace_fn).call(this, placeId, (city) => city.zones.filter((zone) => zone.place_id === placeId));
  }
  async getRules(placeId) {
    return __privateMethod(this, _StaticPublicRepository_instances, forPlace_fn).call(this, placeId, (city) => city.rules.filter((rule) => rule.place_id === placeId));
  }
  async getReality(placeId) {
    return __privateMethod(this, _StaticPublicRepository_instances, forPlace_fn).call(this, placeId, (city) => city.reality.filter((record) => record.place_id === placeId));
  }
  async getFacilities(placeId) {
    return __privateMethod(this, _StaticPublicRepository_instances, forPlace_fn).call(this, placeId, (city) => city.facilities.filter((record) => record.place_id === placeId));
  }
  async getMedia(placeId) {
    return __privateMethod(this, _StaticPublicRepository_instances, forPlace_fn).call(this, placeId, (city) => (city.media ?? []).filter((item) => item.place_id === placeId));
  }
  async getEvidence(placeId) {
    const rules = await this.getRules(placeId);
    const ruleIds = new Set(rules.map((rule) => rule.id));
    return __privateMethod(this, _StaticPublicRepository_instances, forPlace_fn).call(this, placeId, (city) => city.evidence.filter((record) => record.rule_id ? ruleIds.has(record.rule_id) : false));
  }
};
_source = new WeakMap();
_manifest = new WeakMap();
_cities = new WeakMap();
_StaticPublicRepository_instances = new WeakSet();
cityOf_fn = function(cityId, pick) {
  if (!cityId) return Promise.resolve([]);
  return this.loadCity(cityId).then((city) => city ? pick(city) : []);
};
forPlace_fn = async function(placeId, pick) {
  const found = await this.findPlace(placeId);
  return found ? pick(found.city) : [];
};
function bundledDatasetSource(bundle) {
  return {
    async readManifest() {
      return bundle.manifest;
    },
    async readCity(cityId) {
      const city = bundle.cities[cityId];
      if (!city) throw new Error(`city ${cityId} is not in this bundle`);
      return city;
    }
  };
}

// packages/storage-adapters/src/visit.ts
var visitKinds = [
  { key: "check", label: "\u6838\u5BF9\u539F\u544A\u793A", choices: ["\u4ECD\u7136\u4E00\u81F4", "\u5185\u5BB9\u53D8\u4E86", "\u6CA1\u627E\u5230\u544A\u793A", "\u770B\u4E0D\u6E05"] },
  { key: "presence", label: "\u770B\u5230\u52A8\u7269", choices: ["\u7ECF\u8FC7", "\u8FDB\u5165", "\u505C\u7559", "\u4E0D\u786E\u5B9A"] },
  {
    key: "staff",
    label: "\u5DE5\u4F5C\u4EBA\u5458\u56DE\u5E94",
    choices: ["\u660E\u786E\u5141\u8BB8", "\u660E\u786E\u62D2\u7EDD", "\u8981\u6C42\u8C03\u6574", "\u8BF7\u79BB", "\u672A\u89C2\u5BDF\u5230\u4E92\u52A8", "\u4E0D\u6E05\u695A"]
  },
  {
    key: "sign",
    label: "\u65B0\u544A\u793A\u6216\u89C4\u5219\u53D8\u5316",
    choices: ["\u65B0\u544A\u793A", "\u89C4\u5B9A\u6709\u53D8", "\u7591\u4F3C\u64A4\u4E0B", "\u4E34\u65F6\u6D3B\u52A8"]
  },
  {
    key: "experience",
    label: "\u6211\u672C\u4EBA\u7684\u7ECF\u5386",
    choices: ["\u83B7\u51C6\u8FDB\u5165", "\u88AB\u62D2\u7EDD", "\u6709\u6761\u4EF6\u8FDB\u5165", "\u670D\u52A1\u72AC\u901A\u884C\u56F0\u96BE"]
  },
  {
    key: "difference",
    label: "\u4E0E\u9875\u9762\u4E0D\u4E00\u81F4",
    choices: ["\u9002\u7528\u533A\u57DF\u4E0D\u540C", "\u6267\u884C\u6709\u5DEE\u5F02", "\u544A\u793A\u4E0D\u540C", "\u65F6\u95F4\u4E0D\u540C"]
  },
  {
    key: "facility",
    label: "\u8BBE\u65BD\u4E0E\u901A\u9053",
    choices: ["\u72EC\u7ACB\u5165\u53E3", "\u5171\u7528\u901A\u9053", "\u9694\u65AD", "\u996E\u6C34\u70B9", "\u63A8\u8F66", "\u4E13\u7528\u7535\u68AF", "\u8BBE\u65BD\u6545\u969C"]
  },
  {
    key: "correction",
    label: "\u7EA0\u6B63\u573A\u6240\u4FE1\u606F",
    choices: ["\u95E8\u5E97\u540D\u79F0", "\u5730\u5740\u6216\u697C\u5C42", "\u5DF2\u8FC1\u5740", "\u6B47\u4E1A", "\u91CD\u590D\u5730\u70B9"]
  },
  { key: "new", label: "\u8FD9\u91CC\u8FD8\u6CA1\u6536\u5F55", choices: ["\u9910\u5385", "\u5546\u573A", "\u516C\u56ED", "\u5176\u4ED6\u573A\u6240"] },
  {
    key: "dispute",
    label: "\u5F02\u8BAE\u4E0E\u9690\u79C1\u53CD\u9988",
    choices: ["\u5185\u5BB9\u6D89\u53CA\u6211", "\u4F4D\u7F6E\u9519\u6302", "\u8D44\u6599\u6709\u8BEF", "\u56FE\u7247\u6743\u5229", "\u8BF7\u6C42\u590D\u6838"]
  },
  {
    key: "operator",
    label: "\u7BA1\u7406\u65B9\u8BA4\u9886\u4E0E\u58F0\u660E",
    choices: ["\u7533\u8BF7\u8BA4\u9886", "\u66F4\u65B0\u58F0\u660E", "\u4E34\u65F6\u8C03\u6574", "\u56DE\u5E94\u73B0\u573A\u8BB0\u5F55"]
  }
];
var periods = ["\u65F6\u6BB5\u4E0D\u786E\u5B9A", "\u65E9\u95F4", "\u5348\u95F4", "\u4E0B\u5348", "\u665A\u95F4", "\u591C\u95F4", "\u53EA\u8BB0\u5F97\u6708\u4EFD"];
var seenAnimals = ["\u8EAB\u4EFD\u4E0D\u786E\u5B9A", "\u72AC\uFF08\u8EAB\u4EFD\u672A\u6838\uFF09", "\u732B", "\u5176\u4ED6\u52A8\u7269"];
var origins = ["\u4EB2\u773C\u770B\u5230", "\u4EB2\u8033\u542C\u5230", "\u672C\u4EBA\u7ECF\u5386", "\u73B0\u573A\u544A\u793A", "\u516C\u5F00\u516C\u544A", "\u4ED6\u4EBA\u8F6C\u8FF0"];
function fact(id, key = "presence") {
  return {
    id,
    kind: key,
    answer: "",
    zone: "",
    area: "",
    animal: seenAnimals[0],
    origin: "",
    target: "",
    note: "",
    source: "",
    include: true
  };
}
function labelOfKind(key) {
  return key === "photo" ? "\u5BA1\u6838\u9644\u4EF6" : visitKinds.find((k) => k.key === key)?.label ?? "\u5F85\u6838\u5BF9";
}
function today() {
  const t = /* @__PURE__ */ new Date();
  return new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
}
function newVisit(id, city, dataset) {
  return {
    id,
    city,
    dataset,
    revision: 1,
    place: "",
    name: "",
    date: today(),
    period: periods[0],
    facts: [],
    created: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function privateOnly(item) {
  return ["dispute", "operator", "new", "correction", "difference", "check"].includes(item.kind) || item.answer === "\u670D\u52A1\u72AC\u901A\u884C\u56F0\u96BE" || item.origin === "\u4ED6\u4EBA\u8F6C\u8FF0";
}
function issue(v, send = false) {
  if (!v.city || !v.place && !v.name.trim()) return "\u8BF7\u9009\u62E9\u95E8\u5E97\u6216\u586B\u5199\u65B0\u5730\u70B9\u548C\u5730\u5740\u7EBF\u7D22";
  if (!v.date || !/^\d{4}-\d\d-\d\d$/.test(v.date) || isNaN(Date.parse(v.date)) || new Date(v.date).toISOString().slice(0, 10) !== v.date || v.date > today())
    return "\u8BF7\u6838\u5BF9\u53D1\u751F\u65E5\u671F";
  const items = v.facts.filter((f) => !send || f.include);
  if (items.length > 12) return "\u6BCF\u6B21\u6700\u591A 12 \u9879";
  if (!items.length) return "\u81F3\u5C11\u9009\u62E9\u4E00\u6761\u8BB0\u5F55";
  if (!v.place && !items.some((f) => f.kind === "new")) return "\u8BF7\u4FDD\u7559\u65B0\u589E\u573A\u6240\u7EBF\u7D22";
  for (const f of items) {
    const def = visitKinds.find((k) => k.key === f.kind);
    if (!def?.choices.includes(f.answer)) return "\u8BF7\u9009\u62E9\u300C" + labelOfKind(f.kind) + "\u300D\u7684\u5177\u4F53\u60C5\u51B5";
    if (!origins.includes(f.origin)) return "\u8BF7\u9009\u62E9\u4FE1\u606F\u6765\u6E90";
    if (["sign", "correction", "difference", "dispute", "operator"].includes(f.kind) && !f.note.trim())
      return "\u8BF7\u8865\u5145\u539F\u6587\u3001\u5177\u4F53\u5DEE\u5F02\u6216\u6838\u5B9E\u7EBF\u7D22";
    if (f.kind === "new" && v.place) return "\u8BF7\u5148\u5C06\u573A\u6240\u6539\u4E3A\u672A\u6536\u5F55";
    if (f.kind === "check" && !f.target) return "\u8BF7\u6307\u5B9A\u6838\u5BF9\u7684\u539F\u89C4\u5219";
    if (f.source && !/^https:\/\/[\w.-]+(?:\/[^\s]*)?$/i.test(f.source))
      return "\u8BF7\u586B\u5199\u516C\u5F00 HTTPS \u7F51\u9875\u5730\u5740";
    if (send && /(?:1[3-9]\d{9}|[\w.+-]+@[\w.-]+\.\w+|\d{17}[\dX]|\d+栋\d+室)/i.test(
      v.name + f.note + f.area + f.source
    ))
      return "\u8BF7\u79FB\u9664\u53EF\u8BC6\u522B\u7684\u4E2A\u4EBA\u4FE1\u606F";
  }
  return "";
}
function draftFor(v) {
  return {
    id: v.id,
    kind: v.place ? "animal_observation" : "new_place",
    place_id: v.place || "pending-" + v.id,
    city_id: v.city,
    observed_at: v.date,
    source_url: null,
    fields: { revision: v.revision },
    visit: JSON.parse(JSON.stringify(v)),
    state: "SAVED_LOCAL",
    created_at: v.created,
    exported_at: null
  };
}
function packageVisit(v, publicSummary) {
  const error = issue(v, true);
  if (error) throw Error(error);
  const items = v.facts.filter((f) => f.include).map((f) => ({
    id: f.id,
    kind: f.kind,
    zone_id: f.zone || null,
    area: f.area.trim(),
    answer: f.answer,
    origin: f.origin,
    animal: f.animal,
    target: f.target,
    summary: f.note.trim(),
    source_url: f.source.trim(),
    allow_summary: publicSummary && !privateOnly(f)
  }));
  return {
    schema: "petaccess-visit/2",
    submission_id: v.id,
    revision: v.revision,
    dataset: v.dataset,
    terms: {
      version: "2026-12-15",
      accepted_at: (/* @__PURE__ */ new Date()).toISOString(),
      public_summary: publicSummary
    },
    contribution: {
      place_id: v.place || null,
      place_hint: v.place ? "" : v.name.trim(),
      city_id: v.city,
      observed_at: v.period === periods[6] ? v.date.slice(0, 7) : v.date,
      period: v.period,
      items
    }
  };
}
var outcome = {
  received: "\u5DF2\u6536\u5230",
  hold: "\u5F85\u8865\u5145",
  approved: "\u5DF2\u91C7\u7EB3 \xB7 \u5F85\u53D1\u5E03",
  published: "\u5DF2\u53D1\u5E03",
  rejected: "\u672A\u91C7\u7EB3",
  merged: "\u5DF2\u5408\u5E76",
  resolved: "\u5DF2\u5904\u7406",
  withdrawn: "\u5DF2\u64A4\u56DE"
};
function readReceipt(text, v) {
  const r = JSON.parse(text);
  if (r?.id !== v.id || r.revision !== v.revision || typeof r.updated !== "string" || !Array.isArray(r.items) || r.items.length !== v.facts.filter((f) => f.include).length || new Set(r.items.map((i) => i.id)).size !== r.items.length || !r.items.every(
    (i) => v.facts.some((f) => f.id === i.id && f.kind === i.kind && f.include) && Object.prototype.hasOwnProperty.call(outcome, i.status) && typeof i.reason === "string"
  ))
    throw Error("\u56DE\u6267\u4E0E\u6B64\u7248\u672C\u4E0D\u5339\u914D");
  return r;
}

// packages/storage-adapters/src/leads.ts
var leads = [
  {
    id: "sz-lead-1",
    name: "\u81F3\u6B63\u6F6E\u83DC",
    site: "\u534E\u4FA8\u57CE",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html"
  },
  {
    id: "sz-lead-2",
    name: "AVANT",
    site: "\u534E\u4FA8\u57CE",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html"
  },
  {
    id: "sz-lead-3",
    name: "\u5434\xB7\u73B0\u4EE3\u6F6E\u83DC",
    site: "\u534E\u4FA8\u57CE",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html"
  },
  {
    id: "sz-lead-4",
    name: "La Tabl\xE9e",
    site: "\u534E\u4FA8\u57CE",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html"
  },
  {
    id: "sz-lead-5",
    name: "Stone Sal \u8A00\u76D0",
    site: "\u7CA4\u6D77\u91D1\u5730\u5A01\u65B0",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html"
  },
  {
    id: "sz-lead-6",
    name: "\u7CA4\u6D77\u835F",
    site: "\u6DF1\u5733\u6E7E\u777F\u5370",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html"
  },
  {
    id: "sz-lead-7",
    name: "\u9F50\u6B66",
    site: "\u6D77\u5CB8\u57CE",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html"
  },
  {
    id: "sz-lead-8",
    name: "\u6674\u7A7A",
    site: "\u6DF1\u5733\u6E7E\u4E07\u8C61\u57CE",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html"
  },
  {
    id: "sz-lead-9",
    name: "\u6C34\u5CB8\u5341\u91CC",
    site: "\u4E07\u8C61\u524D\u6D77",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html"
  },
  {
    id: "sz-lead-10",
    name: "\u4E91\u749F",
    site: "\u9E4F\u745E\u83B1\u4F5B\u58EB\u9152\u5E97",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html"
  },
  {
    id: "sz-lead-11",
    name: "\u8521\u6F9C\u6E2F\u5F0F\u70B9\u5FC3",
    site: "\u6D77\u5CB8\u57CE",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html"
  },
  {
    id: "sz-lead-12",
    name: "\u5C0F\u5357\u8BB0",
    site: "\u5357\u5934",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html"
  },
  {
    id: "sz-lead-13",
    name: "\u8B7D\u516B\u4ED9",
    site: "\u4E07\u8C61\u5929\u5730",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html"
  },
  {
    id: "sz-lead-14",
    name: "\u5F90\u8BB0\u6D77\u9C9C MASTER",
    site: "\u4FA8\u57CE\u4E00\u53F7",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html"
  },
  {
    id: "sz-lead-15",
    name: "\u7CA4\u6D77\u835F",
    site: "\u79D1\u6280\u56ED",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html"
  },
  {
    id: "sz-lead-16",
    name: "\u8629\u697C",
    site: "\u534E\u5F3A\u5317",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html"
  },
  {
    id: "sz-lead-17",
    name: "\u869D\u95E8\u4E5D\u5F0F",
    site: "\u83B2\u82B1",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html"
  },
  {
    id: "sz-lead-18",
    name: "\u5320\u4F20\u70B9\u5FC3",
    site: "\u4E0A\u6885\u6797",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html"
  },
  {
    id: "sz-lead-19",
    name: "\u9676\u9676\u5C45\xB7\u5EAD\u9662",
    site: "\u5B9D\u5B89\u58F9\u65B9\u57CE",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html"
  },
  {
    id: "sz-lead-20",
    name: "\u5723\u4E30\u57CE\u9152\u5BB6\xB7\u559C\u5BB4",
    site: "\u5B9D\u5B89\u5927\u4EDF\u91CC",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html"
  }
];

// packages/storage-adapters/src/index.ts
var PERSONAL_SCHEMA_VERSION = 1;
var EXPORT_SCHEMA = "petaccess-personal/1";
var MAX_IMPORT_BYTES = 2 * 1024 * 1024;
var NAMESPACE = "pa:v1:";
var StorageUnavailableError = class extends Error {
};
var StorageQuotaError = class extends Error {
};
var _wx;
var WechatStorage = class {
  constructor(wxApi) {
    __publicField(this, "kind", "wechat");
    __privateAdd(this, _wx);
    __privateSet(this, _wx, wxApi);
  }
  async get(key) {
    const value = __privateGet(this, _wx).getStorageSync(key);
    return typeof value === "string" ? value : null;
  }
  async set(key, value) {
    try {
      __privateGet(this, _wx).setStorageSync(key, value);
    } catch (error) {
      throw new StorageQuotaError(String(error));
    }
  }
  async remove(key) {
    __privateGet(this, _wx).removeStorageSync(key);
  }
  async keys() {
    return __privateGet(this, _wx).getStorageInfoSync().keys;
  }
};
_wx = new WeakMap();
var DEFAULT_PREFERENCES = {
  coexistence: {
    focus_animal_allowed_spaces: true,
    focus_animal_restricted_spaces: true,
    focus_observed_presence: true,
    focus_indoor_outdoor_zones: false,
    focus_ground_contact: false,
    focus_management_measures: true,
    focus_freshness: true
  },
  query_role: "browse_public_facts"
};
var DEFAULT_SETTINGS = {
  selected_pet_id: null,
  city_id: null,
  dataset_version: null,
  data_last_checked_at: null
};
var KEYS = {
  meta: `${NAMESPACE}meta`,
  pets: `${NAMESPACE}pets`,
  preferences: `${NAMESPACE}preferences`,
  favorites: `${NAMESPACE}favorites`,
  watches: `${NAMESPACE}watches`,
  history: `${NAMESPACE}history`,
  observations: `${NAMESPACE}observations`,
  drafts: `${NAMESPACE}drafts`,
  settings: `${NAMESPACE}settings`
};
var _storage, _migration, _LocalPersonalRepository_instances, readJson_fn, writeJson_fn;
var LocalPersonalRepository = class {
  constructor(storage) {
    __privateAdd(this, _LocalPersonalRepository_instances);
    __privateAdd(this, _storage);
    __privateAdd(this, _migration, null);
    __privateSet(this, _storage, storage);
  }
  get storageKind() {
    return __privateGet(this, _storage).kind;
  }
  get lastMigration() {
    return __privateGet(this, _migration);
  }
  /** Idempotent; safe to call on every boot and after an app update. */
  async migrate() {
    const meta = await __privateMethod(this, _LocalPersonalRepository_instances, readJson_fn).call(this, KEYS.meta, {});
    const from = meta.schema_version ?? null;
    if (from != null && from > PERSONAL_SCHEMA_VERSION) {
      throw new StorageUnavailableError(
        `personal store schema v${from} is newer than this client (v${PERSONAL_SCHEMA_VERSION}); refusing to rewrite it`
      );
    }
    const migratedKeys = [];
    let dropped = 0;
    if (from == null) {
      await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.preferences, DEFAULT_PREFERENCES);
      await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.settings, DEFAULT_SETTINGS);
      migratedKeys.push(KEYS.preferences, KEYS.settings);
    }
    const pets = await __privateMethod(this, _LocalPersonalRepository_instances, readJson_fn).call(this, KEYS.pets, []);
    const validPets = pets.filter((pet) => isPet(pet));
    if (validPets.length !== pets.length) {
      dropped += pets.length - validPets.length;
      await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.pets, validPets);
      migratedKeys.push(KEYS.pets);
    }
    if (from !== PERSONAL_SCHEMA_VERSION) {
      await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.meta, {
        schema_version: PERSONAL_SCHEMA_VERSION,
        migrated_at: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    __privateSet(this, _migration, {
      from,
      to: PERSONAL_SCHEMA_VERSION,
      migrated_keys: migratedKeys,
      dropped_invalid_records: dropped
    });
    return __privateGet(this, _migration);
  }
  async listPets() {
    return (await __privateMethod(this, _LocalPersonalRepository_instances, readJson_fn).call(this, KEYS.pets, [])).filter(isPet);
  }
  async savePet(pet) {
    const pets = await this.listPets();
    const exists = pets.some((candidate) => candidate.id === pet.id);
    const next = exists ? pets.map((candidate) => candidate.id === pet.id ? pet : candidate) : [...pets, pet];
    await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.pets, next.filter(isPet));
  }
  async deletePet(id) {
    await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.pets, (await this.listPets()).filter((pet) => pet.id !== id));
    const settings = await this.getSettings();
    if (settings.selected_pet_id === id)
      await this.saveSettings({ ...settings, selected_pet_id: null });
  }
  async getPreferences() {
    const stored = await __privateMethod(this, _LocalPersonalRepository_instances, readJson_fn).call(this, KEYS.preferences, {});
    return {
      coexistence: { ...DEFAULT_PREFERENCES.coexistence, ...stored.coexistence ?? {} },
      query_role: stored.query_role ?? DEFAULT_PREFERENCES.query_role
    };
  }
  async savePreferences(value) {
    await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.preferences, value);
  }
  async getSettings() {
    return {
      ...DEFAULT_SETTINGS,
      ...await __privateMethod(this, _LocalPersonalRepository_instances, readJson_fn).call(this, KEYS.settings, {})
    };
  }
  async saveSettings(value) {
    await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.settings, value);
  }
  async listFavorites() {
    return (await __privateMethod(this, _LocalPersonalRepository_instances, readJson_fn).call(this, KEYS.favorites, [])).filter(isFavorite);
  }
  async toggleFavorite(placeId, cityId) {
    const favorites = await this.listFavorites();
    const exists = favorites.some((favorite) => favorite.place_id === placeId);
    const next = exists ? favorites.filter((favorite) => favorite.place_id !== placeId) : [...favorites, { place_id: placeId, city_id: cityId, added_at: (/* @__PURE__ */ new Date()).toISOString() }];
    await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.favorites, next);
    return !exists;
  }
  async isFavorite(placeId) {
    return (await this.listFavorites()).some((favorite) => favorite.place_id === placeId);
  }
  async listWatches() {
    return (await __privateMethod(this, _LocalPersonalRepository_instances, readJson_fn).call(this, KEYS.watches, [])).filter(isFavorite);
  }
  /** 关注 = 只看这个场所的后续变化，和收藏是两份独立的本机清单。 */
  async toggleWatch(placeId, cityId) {
    const watches = await this.listWatches();
    const exists = watches.some((watch) => watch.place_id === placeId);
    const next = exists ? watches.filter((watch) => watch.place_id !== placeId) : [...watches, { place_id: placeId, city_id: cityId, added_at: (/* @__PURE__ */ new Date()).toISOString() }];
    await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.watches, next);
    return !exists;
  }
  async isWatched(placeId) {
    return (await this.listWatches()).some((watch) => watch.place_id === placeId);
  }
  async listHistory() {
    return (await __privateMethod(this, _LocalPersonalRepository_instances, readJson_fn).call(this, KEYS.history, [])).filter(isHistory);
  }
  async recordVisit(placeId, cityId) {
    const history = await this.listHistory();
    const next = [
      { place_id: placeId, city_id: cityId, visited_at: (/* @__PURE__ */ new Date()).toISOString() },
      ...history.filter((entry) => entry.place_id !== placeId)
    ].slice(0, 30);
    await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.history, next);
  }
  async listObservations() {
    return (await __privateMethod(this, _LocalPersonalRepository_instances, readJson_fn).call(this, KEYS.observations, [])).filter(isObservation);
  }
  async saveObservation(observation) {
    const observations = await this.listObservations();
    const exists = observations.some((candidate) => candidate.id === observation.id);
    const next = exists ? observations.map((candidate) => candidate.id === observation.id ? observation : candidate) : [...observations, observation];
    await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.observations, next);
  }
  async deleteObservation(id) {
    await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.observations, (await this.listObservations()).filter((item) => item.id !== id));
  }
  async listDrafts() {
    return (await __privateMethod(this, _LocalPersonalRepository_instances, readJson_fn).call(this, KEYS.drafts, [])).filter(isDraft);
  }
  async saveDraft(draft) {
    const drafts = await this.listDrafts();
    const exists = drafts.some((candidate) => candidate.id === draft.id);
    const next = exists ? drafts.map((candidate) => candidate.id === draft.id ? draft : candidate) : [...drafts, draft];
    await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.drafts, next);
  }
  async deleteDraft(id) {
    await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.drafts, (await this.listDrafts()).filter((draft) => draft.id !== id));
  }
  async snapshot() {
    return {
      pets: await this.listPets(),
      preferences: await this.getPreferences(),
      favorites: await this.listFavorites(),
      watches: await this.listWatches(),
      history: await this.listHistory(),
      observations: await this.listObservations(),
      drafts: await this.listDrafts(),
      settings: await this.getSettings()
    };
  }
  /** The user's own copy of everything. Contains no credentials — there are none. */
  async exportAll() {
    const snapshot = await this.snapshot();
    return JSON.stringify(
      {
        schema: EXPORT_SCHEMA,
        exported_at: (/* @__PURE__ */ new Date()).toISOString(),
        storage: this.storageKind,
        data: snapshot
      },
      null,
      2
    );
  }
  /**
   * Replace personal data from an exported file. The current state is snapshotted
   * first and restored if anything fails, so a bad file cannot leave a half-import.
   */
  async importAll(raw) {
    if (utf8Bytes(raw) > MAX_IMPORT_BYTES) {
      throw new Error(`import file exceeds ${MAX_IMPORT_BYTES} bytes`);
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error("import file is not valid JSON");
    }
    const document = parsed;
    if (document.schema !== EXPORT_SCHEMA) {
      throw new Error(
        `unsupported import schema: ${String(document.schema)} (expected ${EXPORT_SCHEMA})`
      );
    }
    const data = document.data;
    if (!data || typeof data !== "object") throw new Error("import file has no data section");
    const backup = await this.snapshot();
    try {
      if (Array.isArray(data.pets)) await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.pets, data.pets.filter(isPet));
      if (Array.isArray(data.favorites))
        await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.favorites, data.favorites.filter(isFavorite));
      if (Array.isArray(data.observations)) {
        await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.observations, data.observations.filter(isObservation));
      }
      if (Array.isArray(data.drafts))
        await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.drafts, data.drafts.filter(isDraft));
      if (Array.isArray(data.history))
        await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.history, data.history.filter(isHistory));
      if (data.preferences) {
        await this.savePreferences({
          coexistence: {
            ...DEFAULT_PREFERENCES.coexistence,
            ...data.preferences.coexistence ?? {}
          },
          query_role: data.preferences.query_role ?? DEFAULT_PREFERENCES.query_role
        });
      }
      if (data.settings) await this.saveSettings({ ...DEFAULT_SETTINGS, ...data.settings });
      return {
        imported: (data.pets?.length ?? 0) + (data.favorites?.length ?? 0) + (data.observations?.length ?? 0) + (data.drafts?.length ?? 0),
        replaced: true
      };
    } catch (error) {
      await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.pets, backup.pets);
      await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.favorites, backup.favorites);
      await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.observations, backup.observations);
      await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.drafts, backup.drafts);
      await __privateMethod(this, _LocalPersonalRepository_instances, writeJson_fn).call(this, KEYS.history, backup.history);
      await this.savePreferences(backup.preferences);
      await this.saveSettings(backup.settings);
      throw error;
    }
  }
  /** Wipes every personal key, including the schema marker. */
  async clearAll() {
    for (const key of Object.values(KEYS)) await __privateGet(this, _storage).remove(key);
  }
  /**
   * Contribution export: a strict whitelist. Pet profiles, history and personal
   * preferences are never part of what the user sends anywhere, and the file says
   * out loud that it has not been delivered.
   */
  /**
   * An observation becomes a contribution package. Place-level only: the package
   * names a place (and optionally a zone) and carries no coordinate, no pet and no
   * history. Whatever is not on this whitelist does not leave the device.
   */
  async exportObservation(observationId, attachments = [], terms) {
    if (!terms?.version || !terms?.accepted_at) {
      throw new Error("a contribution package must carry the terms the submitter accepted");
    }
    const observation = (await this.listObservations()).find(
      (candidate) => candidate.id === observationId
    );
    if (!observation) throw new Error(`unknown observation ${observationId}`);
    const contribution = {
      kind: "observation",
      place_id: observation.place_id,
      city_id: observation.city_id,
      zone_id: observation.zone_id,
      fact_type: observation.fact_type,
      observed_at: observation.observed_at,
      summary: observation.note,
      source_type: "contributor_observation",
      // Images are never embedded: the package names them, hashes them, and the
      // files travel beside it so a reviewer can look at the picture itself.
      attachments: attachments.length > 0 ? attachments : void 0
    };
    const document = {
      schema: "petaccess-contribution/1",
      exported_at: (/* @__PURE__ */ new Date()).toISOString(),
      submission_id: observation.id,
      revision: 1,
      contribution,
      delivery_status: "EXPORTED_BY_USER",
      not_delivered: true,
      terms: { version: terms.version, accepted_at: terms.accepted_at }
    };
    return { document: JSON.stringify(document, null, 2), contribution };
  }
  async exportContribution(draftId, terms) {
    const draft = (await this.listDrafts()).find((candidate) => candidate.id === draftId);
    if (!draft) throw new Error(`unknown contribution draft ${draftId}`);
    if (draft.visit) throw new Error("\u8BF7\u5728\u8BB0\u5F55\u4E2D\u5FC3\u9009\u62E9\u8981\u5206\u4EAB\u7684\u4E8B\u5B9E");
    if (!terms?.version || !terms.accepted_at || !Number.isFinite(Date.parse(terms.accepted_at))) {
      throw new Error("a contribution draft needs the submitter's accepted terms");
    }
    const document = {
      schema: "petaccess-contribution/1",
      exported_at: (/* @__PURE__ */ new Date()).toISOString(),
      submission_id: draft.id,
      revision: Number(draft.fields.revision ?? 1),
      terms,
      contribution: {
        zone_id: draft.fields.zone_id ?? null,
        kind: draft.kind,
        place_id: draft.place_id,
        city_id: draft.city_id,
        fields: draft.fields,
        source_url: draft.source_url,
        observed_at: draft.observed_at
      },
      delivery_status: "EXPORTED_BY_USER",
      not_delivered: true
    };
    await this.saveDraft({ ...draft, state: "EXPORTED", exported_at: document.exported_at });
    return { document: JSON.stringify(document, null, 2), marked_as: "EXPORTED" };
  }
};
_storage = new WeakMap();
_migration = new WeakMap();
_LocalPersonalRepository_instances = new WeakSet();
readJson_fn = async function(key, fallback) {
  const raw = await __privateGet(this, _storage).get(key);
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};
writeJson_fn = async function(key, value) {
  await __privateGet(this, _storage).set(key, JSON.stringify(value));
};
function utf8Bytes(value) {
  let bytes = 0;
  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0;
    bytes += codePoint < 128 ? 1 : codePoint < 2048 ? 2 : codePoint < 65536 ? 3 : 4;
  }
  return bytes;
}
function isNonEmpty(value) {
  return typeof value === "string" && value.trim().length > 0;
}
function isPet(value) {
  if (value == null || typeof value !== "object") return false;
  const pet = value;
  return isNonEmpty(pet.id) && isNonEmpty(pet.name) && (pet.species === "dog" || pet.species === "cat" || pet.species === "other") && isNonEmpty(pet.created_at);
}
function isFavorite(value) {
  if (value == null || typeof value !== "object") return false;
  const favorite = value;
  return isNonEmpty(favorite.place_id) && isNonEmpty(favorite.city_id);
}
function isObservation(value) {
  if (value == null || typeof value !== "object") return false;
  const observation = value;
  return isNonEmpty(observation.id) && isNonEmpty(observation.place_id) && isNonEmpty(observation.observed_at);
}
function isDraft(value) {
  if (value == null || typeof value !== "object") return false;
  const draft = value;
  return isNonEmpty(draft.id) && isNonEmpty(draft.place_id) && isNonEmpty(draft.kind);
}
function isHistory(value) {
  if (value == null || typeof value !== "object") return false;
  const entry = value;
  return isNonEmpty(entry.place_id) && isNonEmpty(entry.visited_at);
}

// apps/client-wechat/src/core/dataset.ts
var FIXTURE_BANNER = "\u5F00\u53D1\u6D4B\u8BD5\u5939\u5177\u6570\u636E\uFF08fictional fixture\uFF09\xB7 \u4E0D\u4EE3\u8868\u4EFB\u4F55\u771F\u5B9E\u573A\u6240";
function datasetWarnings(manifest) {
  if (manifest.publication_status === "reviewed") return [];
  const reason = manifest.publication_status === "development_fixture" ? "\u5F53\u524D\u6570\u636E\u96C6\u4E3A\u5F00\u53D1\u6D4B\u8BD5\u5939\u5177\uFF08fictional fixture\uFF09\uFF0C\u4E0D\u4EE3\u8868\u4EFB\u4F55\u771F\u5B9E\u573A\u6240\u3002" : `\u5F53\u524D\u6570\u636E\u96C6\u672A\u901A\u8FC7\u5BA1\u6838\u53D1\u5E03\uFF08publication_status=${manifest.publication_status}\uFF09\uFF0C\u4E0D\u4EE3\u8868\u4EFB\u4F55\u771F\u5B9E\u573A\u6240\u3002`;
  return [reason];
}
function createDatasetSource(dataset) {
  return bundledDatasetSource(dataset);
}

// apps/client-wechat/src/core/runtime.ts
function wechatStorageFromGlobal() {
  const wxApi = globalThis.wx;
  if (!wxApi || typeof wxApi.getStorageSync !== "function" || typeof wxApi.setStorageSync !== "function") {
    throw new Error("\u5FAE\u4FE1\u672C\u5730\u5B58\u50A8\uFF08wx\uFF09\u4E0D\u53EF\u7528\uFF0C\u4E2A\u4EBA\u6570\u636E\u5C42\u65E0\u6CD5\u542F\u52A8\u3002");
  }
  return new WechatStorage(wxApi);
}
async function createStaticRuntime(dataset, storage) {
  const publicRepository = new StaticPublicRepository(createDatasetSource(dataset));
  const manifest = await publicRepository.getManifest();
  const adapter = storage ?? wechatStorageFromGlobal();
  const personal = new LocalPersonalRepository(adapter);
  await personal.migrate();
  return {
    manifest,
    publicRepository,
    personal,
    storageKind: adapter.kind,
    warnings: datasetWarnings(manifest)
  };
}
function summarizeRules(rules) {
  const current = rules.filter((rule) => (rule.status ?? "current") === "current");
  const count = (effect) => current.filter((rule) => rule.effect === effect).length;
  return {
    total: rules.length,
    current: current.length,
    allowed: count("allowed"),
    prohibited: count("prohibited"),
    conditional: count("conditional"),
    zoneScoped: current.filter((rule) => rule.zone_id != null).length,
    sources: new Set(rules.map((rule) => rule.source_id)).size
  };
}
function evaluatePlace(bundle, options, dataset) {
  if (!options.animal) return null;
  const query = {
    animal: options.animal,
    place_id: bundle.place.place_id,
    date_time: options.dateTime ?? nowIso(),
    intended_action: options.action,
    zone_id: options.zoneId ?? null,
    declared_role: options.declaredRole ?? null
  };
  const result = evaluate(query, bundle.rules);
  const facts = {};
  for (const source of bundle.sources) {
    for (const rule of bundle.rules) {
      if (rule.source_id !== source.source_id) continue;
      facts[rule.id] = {
        ...facts[rule.id],
        rule_id: rule.id,
        source_id: source.source_id,
        source_type: source.source_type,
        issuer: source.issuer,
        directness: source.directness,
        issuer_verification: source.issuer_verification,
        evidence_strength: source.evidence_strength,
        source_url: source.url,
        rule_layer: rule.rule_layer ?? null,
        mandatory_level: rule.mandatory_level ?? null,
        effective_from: rule.effective_from ?? null,
        effective_to: rule.effective_to ?? null,
        supersedes_rule_id: rule.supersedes_rule_id ?? null,
        source_scope_exact: rule.source_scope_exact ?? null
      };
    }
  }
  for (const rule of bundle.rules) {
    if (!facts[rule.id]) {
      facts[rule.id] = {
        rule_id: rule.id,
        source_id: rule.source_id,
        effective_from: rule.effective_from ?? null
      };
    }
  }
  const answer = buildClientAnswer({
    query,
    place: {
      id: bundle.place.place_id,
      canonical_name: bundle.place.display_name,
      place_type: bundle.place.category
    },
    zone: toZoneFacts(bundle.zones.find((zone) => zone.zone_id === options.zoneId) ?? null),
    result,
    rules: bundle.rules,
    rule_facts: facts,
    dataset,
    now: query.date_time
  });
  return { result, answer };
}
function toZoneFacts(zone) {
  if (!zone) return null;
  return { id: zone.zone_id, name: zone.display_name, zone_type: zone.zone_type };
}
function animalFromPet(pet) {
  return {
    species: pet.species,
    service_role: pet.service_role,
    weight_kg: pet.weight_kg,
    shoulder_height_cm: pet.shoulder_height_cm,
    count: 1
  };
}
async function searchCity(runtime2, text, filters) {
  const outcome2 = await runtime2.publicRepository.search({
    text,
    cityId: filters.cityId,
    category: filters.category ?? null,
    administrativeAreaId: filters.administrativeAreaId ?? null
  });
  const city = await runtime2.publicRepository.loadCity(filters.cityId);
  const byId = new Map((city?.places ?? []).map((place) => [place.place_id, place]));
  return {
    places: outcome2.hits.map((hit) => byId.get(hit.place_id)).filter((place) => place != null),
    reason: outcome2.reason
  };
}
async function loadPlaceBundle(runtime2, placeId) {
  const manifest = await runtime2.publicRepository.getManifest();
  let found = await runtime2.publicRepository.findPlace(placeId);
  if (!found) {
    const redirected = manifest.redirects[placeId];
    if (redirected) found = await runtime2.publicRepository.findPlace(redirected);
  }
  if (!found) return null;
  const { place, city } = found;
  const id = place.place_id;
  const rules = city.rules.filter((rule) => rule.place_id === id);
  const reality = city.reality.filter((record) => record.place_id === id);
  const media = (city.media ?? []).filter((item) => item.place_id === id);
  const ruleIds = new Set(rules.map((rule) => rule.id));
  const observations = new Set(reality.map((record) => record.reality_id));
  const evidence = city.evidence.filter(
    (record) => record.rule_id != null && ruleIds.has(record.rule_id) || record.reality_id != null && observations.has(record.reality_id)
  );
  const sources = new Set(
    [...rules, ...reality, ...media, ...evidence].map((item) => item.source_id)
  );
  return {
    place,
    city,
    rules,
    reality,
    evidence,
    media,
    zones: city.zones.filter((zone) => zone.place_id === id),
    disputes: (city.disputes ?? []).filter((item) => item.place_id === id),
    operatorStatements: (city.operator_statements ?? []).filter(
      (statement) => statement.place_id === id
    ),
    facilities: city.facilities.filter((record) => record.place_id === id),
    sources: city.sources.filter((item) => sources.has(item.source_id))
  };
}

// apps/client-wechat/src/core/format.ts
var ACTION_LABELS = {
  enter: "\u8FDB\u5165",
  pass_through: "\u901A\u884C",
  stay: "\u505C\u7559",
  walk: "\u905B\u72D7",
  off_leash: "\u4E0D\u7275\u7EF3",
  ground_contact: "\u63A5\u89E6\u5730\u9762",
  ride_elevator: "\u4E58\u7535\u68AF",
  ride_transport: "\u4E58\u516C\u5171\u4EA4\u901A",
  use_facility: "\u4F7F\u7528\u8BBE\u65BD",
  dine: "\u5C31\u9910",
  stay_overnight: "\u8FC7\u591C"
};
var ACTION_LIST = RULE_ACTIONS.map((value) => ({
  value,
  label: ACTION_LABELS[value]
}));
var EFFECT_LABELS = {
  allowed: "\u5141\u8BB8\u8FDB\u5165",
  prohibited: "\u9650\u5236\u8FDB\u5165",
  conditional: "\u6709\u6761\u4EF6\u8FDB\u5165",
  unknown: "\u8D44\u6599\u4E0D\u8DB3"
};
var STATUS_LABELS = {
  MATCH: "\u5141\u8BB8\u8FDB\u5165",
  CONDITIONAL: "\u6709\u6761\u4EF6\u8FDB\u5165",
  RESTRICTED: "\u9650\u5236\u8FDB\u5165",
  UNKNOWN: "\u8D44\u6599\u4E0D\u8DB3",
  CONFLICT: "\u89C4\u5219\u51B2\u7A81"
};
var CATEGORY_LABELS = {
  cafe: "\u5496\u5561\u9986",
  restaurant: "\u9910\u996E",
  mall: "\u5546\u573A",
  park: "\u516C\u56ED",
  transit: "\u4EA4\u901A\u67A2\u7EBD",
  culture: "\u6587\u5316\u573A\u9986",
  grocery: "\u5546\u8D85",
  hotel: "\u4F4F\u5BBF",
  other: "\u5176\u4ED6"
};
var CATEGORY_LIST = CATEGORIES.map((value) => ({
  value,
  label: CATEGORY_LABELS[value] ?? value
}));
var LIFECYCLE_LABELS = {
  open: "\u5F00\u653E\u4E2D",
  closed: "\u5DF2\u5173\u95ED",
  relocated: "\u5DF2\u642C\u8FC1",
  renamed: "\u5DF2\u66F4\u540D",
  merged: "\u5DF2\u5408\u5E76"
};
var SPECIES_LIST = [
  { value: "dog", label: "\u72AC" },
  { value: "cat", label: "\u732B" },
  { value: "other", label: "\u5176\u4ED6\u52A8\u7269" }
];
var SERVICE_ROLE_LIST = [
  { value: "none", label: "\u975E\u670D\u52A1\u72AC" },
  { value: "working", label: "\u670D\u52A1\u72AC\uFF08\u5DE5\u4F5C\u4E2D\uFF09" },
  { value: "in_training", label: "\u670D\u52A1\u72AC\uFF08\u8BAD\u7EC3\u4E2D\uFF09" },
  { value: "unknown", label: "\u670D\u52A1\u72AC\uFF08\u8EAB\u4EFD\u672A\u77E5\uFF09" }
];
var QUERY_ROLE_LIST = [
  { value: "browse_public_facts", label: "\u4EC5\u6D4F\u89C8\u516C\u5F00\u4E8B\u5B9E" },
  { value: "with_animal", label: "\u643A\u52A8\u7269\u67E5\u8BE2" },
  { value: "personal_coexistence_preference", label: "\u6309\u4E2A\u4EBA\u5171\u5904\u504F\u597D\u6D4F\u89C8" }
];
var ANIMAL_SCOPE_LABELS = {
  dog: "\u72AC",
  cat: "\u732B",
  ordinary_pet: "\u666E\u901A\u5BA0\u7269",
  service_dog: "\u670D\u52A1\u72AC",
  other: "\u5176\u4ED6\u52A8\u7269"
};
var FACT_TYPE_LIST = [
  { value: "seen_on_site", label: "\u73B0\u573A\u89C1\u5230\u52A8\u7269" },
  { value: "signage", label: "\u73B0\u573A\u6807\u8BC6" },
  { value: "staff_statement", label: "\u5DE5\u4F5C\u4EBA\u5458\u53E3\u5F84" },
  { value: "facility_change", label: "\u8BBE\u65BD\u53D8\u5316" },
  { value: "other", label: "\u5176\u4ED6\u89C2\u5BDF" }
];
var CONTRIBUTION_KIND_LIST = [
  { value: "place_correction", label: "\u573A\u6240\u4FE1\u606F\u7EA0\u9519" },
  { value: "rule_change", label: "\u89C4\u5219\u4FEE\u8BA2\u5EFA\u8BAE" },
  { value: "new_rule", label: "\u8865\u5145\u65B0\u89C4\u5219" },
  { value: "animal_observation", label: "\u52A8\u7269\u89C2\u5BDF\u8BB0\u5F55" }
];
var CONDITION_LABELS = {
  leash_required: "\u7275\u5F15",
  muzzle_required: "\u5634\u5957",
  carrier_required: "\u822A\u7A7A\u7BB1/\u80CC\u5305",
  stroller_required: "\u63A8\u8F66",
  no_ground: "\u4E0D\u5F97\u843D\u5730",
  registration_required: "\u72AC\u53EA\u767B\u8BB0",
  vaccination_required: "\u75AB\u82D7\u63A5\u79CD",
  reservation_required: "\u9884\u7EA6",
  advance_notice_required: "\u63D0\u524D\u544A\u77E5",
  designated_entrance: "\u6307\u5B9A\u5165\u53E3",
  designated_elevator: "\u6307\u5B9A\u7535\u68AF",
  designated_route: "\u6307\u5B9A\u8DEF\u7EBF",
  max_weight_kg: "\u4F53\u91CD\u4E0A\u9650",
  min_weight_kg: "\u4F53\u91CD\u4E0B\u9650",
  max_shoulder_height_cm: "\u80A9\u9AD8\u4E0A\u9650",
  max_count: "\u6570\u91CF\u4E0A\u9650",
  time_windows: "\u65F6\u6BB5\u9650\u5236",
  date_windows: "\u65E5\u671F\u9650\u5236"
};
function conditionTypeLabel(type) {
  return CONDITION_LABELS[type] ?? type;
}
function formatCondition(cond) {
  const type = cond.condition_type;
  const label = conditionTypeLabel(type);
  if (type === "time_windows" || type === "date_windows") {
    const raw = cond.value_json;
    const windows = Array.isArray(raw) ? raw : raw ? [raw] : [];
    const parts = windows.map((window) => {
      if (!window || !window.start || !window.end) return null;
      const days = Array.isArray(window.days) && window.days.length === 7 ? "" : "\uFF08\u6307\u5B9A\u65E5\uFF09";
      return `${window.start}\u2013${window.end}${days}`;
    }).filter((part) => part != null);
    return `${label}\uFF1A${parts.length > 0 ? parts.join("\u3001") : "\u89C1\u89C4\u5219\u539F\u6587"}`;
  }
  if (cond.value_numeric != null) {
    const sign = type.startsWith("max") ? "\u2264" : type.startsWith("min") ? "\u2265" : "\uFF1D";
    const unit = type === "max_count" ? " \u53EA" : type.includes("weight") ? " kg" : type.includes("height") ? " cm" : "";
    return `${label} ${sign} ${cond.value_numeric}${unit}`;
  }
  if (cond.value_flag === true) return `\u9700${label}`;
  if (cond.value_flag === false) return `\u65E0\u9700${label}`;
  if (cond.value_text) return `${label}\uFF1A${cond.value_text}`;
  return label;
}
function actionLabel(action) {
  return ACTION_LABELS[action] ?? action;
}
function effectLabel(effect) {
  return EFFECT_LABELS[effect] ?? effect;
}
function effectClass(effect) {
  if (effect === "allowed") return "chip-ok";
  if (effect === "prohibited") return "chip-no";
  if (effect === "conditional") return "chip-cond";
  return "chip-unknown";
}
function statusLabel(status) {
  return STATUS_LABELS[status] ?? status;
}
function categoryLabel(category) {
  return CATEGORY_LABELS[category] ?? category;
}
function lifecycleLabel(status) {
  return LIFECYCLE_LABELS[status] ?? status;
}
function speciesLabel(species) {
  return SPECIES_LIST.find((item) => item.value === species)?.label ?? species;
}
function serviceRoleLabel(role) {
  return SERVICE_ROLE_LIST.find((item) => item.value === role)?.label ?? role;
}
function queryRoleLabel(role) {
  return QUERY_ROLE_LIST.find((item) => item.value === role)?.label ?? role;
}
function factTypeLabel(type) {
  return FACT_TYPE_LIST.find((item) => item.value === type)?.label ?? type;
}
function contributionKindLabel(kind) {
  return CONTRIBUTION_KIND_LIST.find((item) => item.value === kind)?.label ?? kind;
}
function animalScopeLabel(scope) {
  return ANIMAL_SCOPE_LABELS[scope] ?? scope;
}
function optionIndex(list, value) {
  const index = list.findIndex((item) => item.value === value);
  return index === -1 ? 0 : index;
}
function searchReasonText(reason, _searchText) {
  if (reason === "no_match") return "\u6CA1\u6709\u5339\u914D\u7684\u573A\u6240\uFF0C\u6362\u4E2A\u5173\u952E\u8BCD\u6216\u6E05\u9664\u7B5B\u9009\u8BD5\u8BD5\u3002";
  if (reason === "city_not_loaded") return "\u5F53\u524D\u57CE\u5E02\u6570\u636E\u672A\u968F\u5C0F\u7A0B\u5E8F\u5185\u7F6E\u3002";
  return "";
}
function formatDate(value) {
  if (!value) return "";
  return value.length >= 10 ? value.slice(0, 10) : value;
}
function formatDateTime(value) {
  if (!value) return "";
  return value.length >= 16 ? value.slice(0, 16).replace("T", " ") : value;
}
function randomId() {
  const uuid = globalThis.crypto?.randomUUID?.();
  if (uuid) return uuid;
  return "pa-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

// apps/client-wechat/src/core/coords.ts
var A = 6378245;
var EE = 0.006693421622965943;
function outOfChina({ lat, lng }) {
  return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;
}
function transformLat(x, y) {
  let ret = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  ret += (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3;
  ret += (20 * Math.sin(y * Math.PI) + 40 * Math.sin(y / 3 * Math.PI)) * 2 / 3;
  ret += (160 * Math.sin(y / 12 * Math.PI) + 320 * Math.sin(y * Math.PI / 30)) * 2 / 3;
  return ret;
}
function transformLng(x, y) {
  let ret = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  ret += (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3;
  ret += (20 * Math.sin(x * Math.PI) + 40 * Math.sin(x / 3 * Math.PI)) * 2 / 3;
  ret += (150 * Math.sin(x / 12 * Math.PI) + 300 * Math.sin(x / 30 * Math.PI)) * 2 / 3;
  return ret;
}
function wgs84ToGcj02(point) {
  if (outOfChina(point)) return { lat: point.lat, lng: point.lng };
  const dLat = transformLat(point.lng - 105, point.lat - 35);
  const dLng = transformLng(point.lng - 105, point.lat - 35);
  const radLat = point.lat / 180 * Math.PI;
  let magic = Math.sin(radLat);
  magic = 1 - EE * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  return {
    lat: point.lat + dLat * 180 / (A * (1 - EE) / (magic * sqrtMagic) * Math.PI),
    lng: point.lng + dLng * 180 / (A / sqrtMagic * Math.cos(radLat) * Math.PI)
  };
}

// apps/client-wechat/src/core/state.ts
var EMPTY_SUMMARY = {
  total: 0,
  current: 0,
  allowed: 0,
  prohibited: 0,
  conditional: 0,
  zoneScoped: 0,
  sources: 0
};
var state = {
  ready: false,
  error: null,
  manifest: null,
  cities: [],
  cityId: null,
  fixture: false,
  banner: null,
  warnings: [],
  places: [],
  searchText: "",
  searchAreaId: null,
  placeAreas: [],
  placeNames: {},
  queryAnimal: "profile",
  searchReason: null,
  searching: false,
  bundle: null,
  bundleError: null,
  ruleSummary: null,
  pets: [],
  activePetId: null,
  queryRole: "browse_public_facts",
  action: "enter",
  zoneId: null,
  answer: null,
  answerStatus: null,
  favorites: [],
  watches: [],
  history: [],
  observations: [],
  drafts: [],
  preferences: { ...DEFAULT_PREFERENCES },
  storageKind: "unknown"
};
var runtime = null;
function getState() {
  return state;
}
function getRuntimeOrNull() {
  return runtime;
}
async function boot(dataset, storageOverride) {
  try {
    runtime = await createStaticRuntime(dataset, storageOverride);
    const snapshot = await runtime.personal.snapshot();
    state.manifest = runtime.manifest;
    state.cities = runtime.manifest.supported_cities;
    state.warnings = runtime.warnings;
    state.fixture = runtime.manifest.publication_status !== "reviewed";
    state.banner = runtime.manifest.publication_status === "development_fixture" ? FIXTURE_BANNER : null;
    state.storageKind = runtime.storageKind;
    state.pets = snapshot.pets;
    state.preferences = snapshot.preferences;
    state.queryRole = snapshot.preferences.query_role;
    state.queryAnimal = state.queryRole === "with_animal" ? "profile" : "dog";
    state.searchAreaId = null;
    state.error = null;
    state.bundle = null;
    state.zoneId = null;
    state.action = "enter";
    state.answer = null;
    state.answerStatus = null;
    state.ruleSummary = null;
    state.favorites = snapshot.favorites;
    state.watches = snapshot.watches ?? [];
    state.history = snapshot.history ?? [];
    state.observations = snapshot.observations;
    state.drafts = snapshot.drafts;
    state.activePetId = snapshot.settings.selected_pet_id && snapshot.pets.some((pet) => pet.id === snapshot.settings.selected_pet_id) ? snapshot.settings.selected_pet_id : snapshot.pets[0]?.id ?? null;
    const preferred = snapshot.settings.city_id && state.cities.some((city) => city.city_id === snapshot.settings.city_id) ? snapshot.settings.city_id : state.cities[0]?.city_id ?? null;
    state.cityId = preferred;
    state.ready = true;
    await search("");
  } catch (error) {
    state.error = error instanceof Error ? error.message : String(error);
    state.ready = false;
  }
}
async function selectCity(cityId) {
  if (!runtime) return;
  state.cityId = cityId;
  state.searchAreaId = null;
  state.zoneId = null;
  state.bundle = null;
  state.bundleError = null;
  state.answer = null;
  state.answerStatus = null;
  state.ruleSummary = null;
  const settings = await runtime.personal.getSettings();
  await runtime.personal.saveSettings({
    ...settings,
    city_id: cityId,
    dataset_version: runtime.manifest.dataset_version
  });
  await search("");
}
async function search(text, options = {}) {
  if (options.areaId !== void 0) state.searchAreaId = options.areaId;
  if (!runtime || !state.cityId) {
    state.places = [];
    state.searchReason = "city_not_loaded";
    return;
  }
  state.searchText = text;
  state.searching = true;
  try {
    const outcome2 = await searchCity(runtime, text, {
      cityId: state.cityId,
      administrativeAreaId: state.searchAreaId
    });
    state.places = outcome2.places;
    state.searchReason = outcome2.reason;
    const city = await runtime.publicRepository.loadCity(state.cityId);
    const areaMap = /* @__PURE__ */ new Map();
    for (const place of city?.places ?? []) {
      if (!place.administrative_area_id || !place.administrative_area_name) continue;
      const entry = areaMap.get(place.administrative_area_id) ?? {
        id: place.administrative_area_id,
        name: place.administrative_area_name,
        count: 0
      };
      entry.count += 1;
      areaMap.set(place.administrative_area_id, entry);
    }
    state.placeAreas = [...areaMap.values()].sort((a, b) => b.count - a.count);
    state.placeNames = Object.fromEntries(
      (city?.places ?? []).map((place) => [place.place_id, place.display_name])
    );
  } finally {
    state.searching = false;
  }
}
async function setSearchArea(areaId) {
  await search(state.searchText, { areaId });
}
async function cityCovers(cityId) {
  if (!runtime) return {};
  const city = await runtime.publicRepository.loadCity(cityId);
  return Object.fromEntries(
    (city?.media ?? []).filter((item) => item.role === "cover").map((item) => [item.place_id, `/${item.url}`])
  );
}
async function exportObservationPackage(observationId, terms) {
  if (!runtime) throw new Error("runtime not ready");
  const { document } = await runtime.personal.exportObservation(observationId, [], terms);
  return document;
}
async function openPlace(placeId) {
  if (!runtime) return;
  state.bundleError = null;
  const bundle = await loadPlaceBundle(runtime, placeId);
  if (!bundle) {
    state.bundle = null;
    state.ruleSummary = null;
    state.answer = null;
    state.zoneId = null;
    state.answerStatus = null;
    state.bundleError = "not_in_dataset";
    return;
  }
  state.bundle = bundle;
  state.zoneId = null;
  state.ruleSummary = summarizeRules(bundle.rules);
  await runtime.personal.recordVisit(placeId, bundle.place.city_id);
  state.history = await runtime.personal.listHistory();
  recomputeAnswer();
}
function recomputeAnswer() {
  if (!runtime || !state.bundle) {
    state.answer = null;
    state.answerStatus = null;
    return;
  }
  const animal = selectedAnimal();
  const evaluated = evaluatePlace(
    state.bundle,
    { animal, action: state.action, zoneId: state.zoneId, declaredRole: null, dateTime: nowIso() },
    {
      dataset_version: runtime.manifest.dataset_version,
      published_at: runtime.manifest.published_at
    }
  );
  state.answer = evaluated?.answer ?? null;
  state.answerStatus = evaluated?.result.status ?? null;
}
async function setActivePet(petId) {
  if (!runtime) return;
  state.activePetId = petId;
  const settings = await runtime.personal.getSettings();
  await runtime.personal.saveSettings({ ...settings, selected_pet_id: petId });
  state.queryAnimal = "profile";
  if (petId) state.queryRole = "with_animal";
  recomputeAnswer();
}
async function setQueryRole(role) {
  if (!runtime) return;
  state.queryRole = role;
  state.queryAnimal = role === "with_animal" ? "profile" : "dog";
  const preferences = {
    ...state.preferences,
    query_role: role
  };
  state.preferences = preferences;
  await runtime.personal.savePreferences(preferences);
  recomputeAnswer();
}
function setAction(action) {
  state.action = action;
  recomputeAnswer();
}
function setZone(zoneId) {
  state.zoneId = state.bundle?.zones.some((zone) => zone.zone_id === zoneId) ? zoneId : null;
  recomputeAnswer();
}
async function savePet(input) {
  if (!runtime) throw new Error("runtime not ready");
  const existing = state.pets.find((pet2) => pet2.id === input.id) ?? null;
  const now = nowIso();
  const pet = {
    id: existing?.id ?? input.id ?? randomId(),
    name: input.name,
    species: input.species,
    breed: input.breed ?? existing?.breed ?? null,
    weight_kg: input.weight_kg ?? existing?.weight_kg ?? null,
    shoulder_height_cm: input.shoulder_height_cm ?? existing?.shoulder_height_cm ?? null,
    service_role: input.service_role ?? existing?.service_role ?? "none",
    birthday: input.birthday ?? existing?.birthday ?? null,
    neutered: input.neutered ?? existing?.neutered ?? null,
    handling: input.handling ?? existing?.handling ?? null,
    friendly_with_children: input.friendly_with_children ?? existing?.friendly_with_children ?? "unknown",
    friendly_with_dogs: input.friendly_with_dogs ?? existing?.friendly_with_dogs ?? "unknown",
    vaccination_valid_until: input.vaccination_valid_until ?? existing?.vaccination_valid_until ?? null,
    vaccination_note: input.vaccination_note ?? existing?.vaccination_note ?? null,
    gear: input.gear ?? existing?.gear ?? [],
    confirmed_by_user: input.confirmed_by_user ?? true,
    notes: input.notes ?? existing?.notes ?? null,
    created_at: existing?.created_at ?? now,
    updated_at: now
  };
  await runtime.personal.savePet(pet);
  state.pets = await runtime.personal.listPets();
  if (!state.activePetId) await setActivePet(pet.id);
  recomputeAnswer();
  return pet;
}
async function deletePet(id) {
  if (!runtime) return;
  await runtime.personal.deletePet(id);
  state.pets = await runtime.personal.listPets();
  if (state.activePetId === id) await setActivePet(state.pets[0]?.id ?? null);
  recomputeAnswer();
}
async function toggleFavorite(placeId) {
  if (!runtime) throw new Error("runtime not ready");
  const cityId = state.bundle?.place.city_id ?? state.cityId ?? "";
  const added = await runtime.personal.toggleFavorite(placeId, cityId);
  state.favorites = await runtime.personal.listFavorites();
  return added;
}
function isFavorite2(placeId) {
  return state.favorites.some((favorite) => favorite.place_id === placeId);
}
async function toggleWatch(placeId) {
  if (!runtime) throw new Error("runtime not ready");
  const cityId = state.bundle?.place.city_id ?? state.cityId ?? "";
  const added = await runtime.personal.toggleWatch(placeId, cityId);
  state.watches = await runtime.personal.listWatches();
  return added;
}
function isWatched(placeId) {
  return state.watches.some((watch) => watch.place_id === placeId);
}
async function addObservation(input) {
  if (!runtime) throw new Error("runtime not ready");
  const found = await runtime.publicRepository.findPlace(input.placeId);
  if (!found) throw new Error("\u8BF7\u9009\u62E9\u5F53\u524D\u6570\u636E\u5305\u4E2D\u7684\u573A\u6240");
  const observation = {
    id: randomId(),
    place_id: input.placeId,
    city_id: found.place.city_id,
    zone_id: state.bundle?.place.place_id === input.placeId ? state.zoneId : null,
    fact_type: input.factType,
    observed_at: input.observedAt,
    note: input.note,
    created_at: nowIso()
  };
  await runtime.personal.saveObservation(observation);
  state.observations = await runtime.personal.listObservations();
  return observation;
}
async function deleteObservation(id) {
  if (!runtime) return;
  await runtime.personal.deleteObservation(id);
  state.observations = await runtime.personal.listObservations();
}
async function addDraft(input) {
  if (!runtime) throw new Error("runtime not ready");
  const found = await runtime.publicRepository.findPlace(input.placeId);
  if (!found) throw new Error("\u8BF7\u9009\u62E9\u5F53\u524D\u6570\u636E\u5305\u4E2D\u7684\u573A\u6240");
  const draft = {
    id: randomId(),
    kind: input.kind,
    place_id: input.placeId,
    city_id: found.place.city_id,
    fields: input.fields,
    source_url: input.sourceUrl,
    observed_at: input.observedAt,
    state: "SAVED_LOCAL",
    created_at: nowIso(),
    exported_at: null
  };
  await runtime.personal.saveDraft(draft);
  state.drafts = await runtime.personal.listDrafts();
  return draft;
}
async function deleteDraft(id) {
  if (!runtime) return;
  await runtime.personal.deleteDraft(id);
  state.drafts = await runtime.personal.listDrafts();
}
async function exportContributionDocument(id, terms) {
  if (!runtime) throw new Error("runtime not ready");
  const { document } = await runtime.personal.exportContribution(id, terms);
  state.drafts = await runtime.personal.listDrafts();
  return document;
}
async function exportPersonalDocument() {
  if (!runtime) throw new Error("runtime not ready");
  return runtime.personal.exportAll();
}
async function importPersonal(raw) {
  if (!runtime) throw new Error("runtime not ready");
  const result = await runtime.personal.importAll(raw);
  const snapshot = await runtime.personal.snapshot();
  state.pets = snapshot.pets;
  state.favorites = snapshot.favorites;
  state.watches = snapshot.watches ?? [];
  state.history = snapshot.history ?? [];
  state.observations = snapshot.observations;
  state.drafts = snapshot.drafts;
  state.preferences = snapshot.preferences;
  if (state.activePetId && !state.pets.some((pet) => pet.id === state.activePetId)) {
    state.activePetId = state.pets[0]?.id ?? null;
  }
  recomputeAnswer();
  return result;
}
async function clearPersonalData() {
  if (!runtime) return;
  await runtime.personal.clearAll();
  const snapshot = await runtime.personal.snapshot();
  state.pets = snapshot.pets;
  state.favorites = snapshot.favorites;
  state.watches = snapshot.watches ?? [];
  state.history = snapshot.history ?? [];
  state.observations = snapshot.observations;
  state.drafts = snapshot.drafts;
  state.activePetId = null;
  state.preferences = snapshot.preferences;
  state.queryRole = snapshot.preferences.query_role;
  state.queryAnimal = "dog";
  state.zoneId = null;
  state.action = "enter";
  recomputeAnswer();
}
function datasetInfo() {
  return {
    version: state.manifest?.dataset_version ?? null,
    publishedAt: state.manifest?.published_at ?? null,
    status: state.manifest?.publication_status ?? null,
    coverage: state.manifest?.coverage_statistics ?? null
  };
}
function selectedAnimal() {
  if (state.queryRole === "browse_public_facts") return null;
  if (state.queryAnimal === "profile" && state.queryRole === "with_animal") {
    const pet = state.pets.find((item) => item.id === state.activePetId);
    if (pet) return animalFromPet(pet);
  }
  return {
    species: state.queryAnimal === "cat" ? "cat" : "dog",
    service_role: state.queryAnimal === "service_dog" ? "working" : "none",
    count: 1
  };
}
function queryAnimals() {
  const choices = [
    { value: "dog", label: "\u72AC" },
    { value: "cat", label: "\u732B" }
  ];
  if (state.queryRole === "with_animal") {
    choices.push({ value: "service_dog", label: "\u670D\u52A1\u72AC\uFF08\u5DE5\u4F5C\u4E2D\uFF09" });
    const pet = state.pets.find((item) => item.id === state.activePetId);
    if (pet) choices.push({ value: "profile", label: pet.name });
  }
  return choices;
}
function setQueryAnimal(value) {
  if (!queryAnimals().some((choice) => choice.value === value)) return;
  state.queryAnimal = value;
  recomputeAnswer();
}
function diningRows(bundle) {
  return bundle.place.category === "restaurant" ? diningGuide(selectedAnimal(), bundle.place.place_id, bundle.zones, bundle.rules, nowIso()) : [];
}
function zoneAnswers(bundle) {
  const animal = selectedAnimal();
  if (!animal) return [];
  const date = nowIso();
  const zones = [{ zone_id: null, display_name: "\u573A\u6240\u901A\u5219" }, ...bundle.zones];
  return zones.map((zone) => {
    const result = evaluate(
      {
        place_id: bundle.place.place_id,
        animal,
        date_time: date,
        zone_id: zone.zone_id,
        intended_action: state.action
      },
      bundle.rules
    );
    const matched = bundle.rules.filter((rule) => result.matched_rules.includes(rule.id));
    return {
      id: zone.zone_id ?? "",
      name: zone.display_name,
      status: result.status,
      label: statusLabel(result.status),
      conditions: matched.flatMap((rule) => (rule.conditions ?? []).map(formatCondition)).join(" \xB7 "),
      sourceIds: matched.map((rule) => rule.source_id),
      verified: matched.length && matched.every((rule) => rule.last_verified_at) ? matched.map((rule) => rule.last_verified_at).sort()[0].slice(0, 10) : "\u5F85\u6838\u5B9E"
    };
  });
}
async function recentRecords(limit = 6) {
  if (!runtime || !state.cityId) return [];
  const city = await runtime.publicRepository.loadCity(state.cityId);
  if (!city) return [];
  const names = new Map(city.places.map((place) => [place.place_id, place.display_name]));
  return [...city.reality].sort((a, b) => a.observed_at < b.observed_at ? 1 : -1).slice(0, limit).map((record) => ({
    id: record.reality_id,
    placeId: record.place_id,
    place: names.get(record.place_id) || "\u672A\u77E5\u573A\u6240",
    date: record.observed_at.slice(0, 10),
    summary: record.summary
  }));
}
async function discoveryRows(allCity = false) {
  if (!runtime || !state.cityId) return [];
  const city = await runtime.publicRepository.loadCity(state.cityId);
  if (!city) return [];
  return (allCity ? city.places : state.places).map((place) => directoryRow(city, place));
}
function placeholderFor(category) {
  const raw = String(category ?? "").toLowerCase();
  const map = {
    cafe: "restaurant",
    coffee: "restaurant",
    dining: "restaurant",
    metro: "transit",
    bus: "transit",
    station: "transit"
  };
  const key = map[raw] ?? raw;
  const known = ["park", "restaurant", "mall", "transit"].includes(key) ? key : "park";
  return `/placeholders/${known}.png`;
}
function directoryRow(city, place) {
  const id = place.place_id;
  const rules = city.rules.filter((rule) => rule.place_id === id);
  const zones = city.zones.filter((zone) => zone.place_id === id);
  const cover = city.media?.find(
    (item) => item.place_id === id && item.role === "cover" && item.media_type === "image"
  );
  const rows = zoneAnswers({ place, zones, rules });
  const answers = rows.filter((row) => row.id || row.status !== "UNKNOWN" || !zones.length);
  const latest = city.reality.filter((item) => item.place_id === id).map((item) => item.observed_at).sort().pop();
  return {
    id,
    name: place.display_name,
    area: place.administrative_area_name || "\u533A\u57DF\u5F85\u6838\u5B9E",
    category: categoryLabel(place.category),
    categoryKey: place.category,
    updated: place.updated_at ? place.updated_at.slice(0, 10) : null,
    answers,
    cover: cover ? "/" + cover.url : null,
    placeholder: placeholderFor(place.category),
    latitude: place.location ? wgs84ToGcj02(place.location).lat : null,
    longitude: place.location ? wgs84ToGcj02(place.location).lng : null,
    facts: rules.filter((rule) => (rule.status ?? "current") === "current").length,
    latest: latest?.slice(0, 10) ?? null
  };
}
