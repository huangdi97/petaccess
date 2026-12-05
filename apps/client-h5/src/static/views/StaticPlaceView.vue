<script setup lang="ts">
/**
 * 场所详情：身份 → 规则 → 现场 → 设施 → 来源/证据 → 个体判断。
 * 页面不做规则计算：判断来自 domain-core，本页只呈现它和它的依据。
 */
import { computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { RULE_ACTIONS, type RuleAction } from "@petaccess/domain-core";
import {
  isFavorite,
  notify,
  openPlace,
  setAction,
  setQueryRole,
  setZone,
  state,
  toggleFavorite,
  type QueryRole,
} from "../store";
import {
  actionLabel,
  categoryLabel,
  conditionLabel,
  directnessLabel,
  effectLabel,
  formatTimestamp,
  freshnessLabel,
  ROLE_LABELS,
  scopeLabel,
  sourceTypeLabel,
} from "../labels";

const route = useRoute();
const router = useRouter();

const bundle = computed(() => state.bundle);
const actions = RULE_ACTIONS.map((value) => ({ value, label: actionLabel(value) }));
const roles: QueryRole[] = ["browse_public_facts", "with_animal", "personal_coexistence_preference"];

const placeRules = computed(() => (bundle.value?.rules ?? []).filter((rule) => rule.zone_id == null));
const zoneGroups = computed(() => {
  const groups = new Map<string, typeof bundle.value extends null ? never[] : NonNullable<typeof bundle.value>["rules"]>();
  for (const rule of bundle.value?.rules ?? []) {
    if (!rule.zone_id) continue;
    const list = groups.get(rule.zone_id) ?? [];
    list.push(rule);
    groups.set(rule.zone_id, list);
  }
  return [...groups.entries()].map(([zoneId, rules]) => ({
    zoneId,
    zoneName: bundle.value?.zones.find((zone) => zone.zone_id === zoneId)?.display_name ?? zoneId.slice(0, 8),
    rules,
  }));
});

const citedSources = computed(() => {
  const current = bundle.value;
  if (!current) return [];
  const ids = new Set(current.rules.map((rule) => rule.source_id));
  return current.sources.filter((source) => ids.has(source.source_id));
});

function sourceOf(sourceId: string | null | undefined) {
  return bundle.value?.sources.find((source) => source.source_id === sourceId) ?? null;
}
function zoneName(zoneId: string | null): string {
  if (!zoneId) return "全场所";
  return bundle.value?.zones.find((zone) => zone.zone_id === zoneId)?.display_name ?? zoneId.slice(0, 8);
}

async function copyLink(): Promise<void> {
  try {
    await navigator.clipboard.writeText(window.location.href);
    notify("已复制场所链接");
  } catch {
    notify("复制失败，请手动复制地址栏链接");
  }
}

async function toggleFavoriteHere(): Promise<void> {
  const placeId = bundle.value?.place.place_id;
  if (placeId) await toggleFavorite(placeId);
}

watch(
  () => route.params.id,
  (id) => {
    if (typeof id === "string") void openPlace(id);
  },
  { immediate: true },
);
</script>

<template>
  <section class="pa-page">
    <p v-if="state.bundleLoading" class="pa-note">正在读取场所数据…</p>
    <div v-else-if="state.bundleError" class="pa-empty">
      <strong>该场所未包含在当前数据包中</strong>
      <p class="pa-fine">数据版本 {{ state.manifest?.dataset_version }}。场所可能已撤回、改名或尚未收录。</p>
      <button type="button" class="pa-secondary" @click="router.push('/spaces')">返回空间列表</button>
    </div>

    <template v-else-if="bundle">
      <header class="pa-identity">
        <p class="pa-eyebrow">{{ categoryLabel(bundle.place.category) }}</p>
        <h1>{{ bundle.place.display_name }}</h1>
        <p v-if="bundle.place.aliases.length" class="pa-alias">别名：{{ bundle.place.aliases.join(" · ") }}</p>
        <dl class="pa-meta">
          <div><dt>城市 / 区域</dt><dd>{{ bundle.place.city_id }} / {{ bundle.place.administrative_area_name ?? "未收录" }}</dd></div>
          <div><dt>地址</dt><dd>{{ bundle.place.address ?? "未收录" }}</dd></div>
          <div><dt>坐标</dt><dd>{{ bundle.place.location ? `${bundle.place.location.lat}, ${bundle.place.location.lng}（来源：${bundle.place.coordinate_source}）` : "未收录坐标" }}</dd></div>
          <div><dt>场所状态</dt><dd>{{ bundle.place.lifecycle_status }}</dd></div>
          <div><dt>数据更新时间</dt><dd>{{ formatTimestamp(bundle.place.updated_at) }}</dd></div>
        </dl>
        <div class="pa-place-actions">
          <button type="button" class="pa-secondary" @click="toggleFavoriteHere">
            {{ isFavorite(bundle.place.place_id) ? "已收藏" : "收藏" }}
          </button>
          <button type="button" class="pa-secondary" @click="copyLink">复制链接</button>
          <button type="button" class="pa-secondary" @click="router.push('/records')">记录现场</button>
        </div>
      </header>

      <section class="pa-block">
        <h2>查询语境</h2>
        <div class="pa-controls">
          <label class="pa-field">
            <span>我的角色</span>
            <select :value="state.queryRole" @change="setQueryRole(($event.target as HTMLSelectElement).value as QueryRole)">
              <option v-for="role in roles" :key="role" :value="role">{{ ROLE_LABELS[role] }}</option>
            </select>
          </label>
          <label class="pa-field">
            <span>打算做什么</span>
            <select :value="state.action" @change="setAction(($event.target as HTMLSelectElement).value as RuleAction)">
              <option v-for="entry in actions" :key="entry.value" :value="entry.value">{{ entry.label }}</option>
            </select>
          </label>
          <label class="pa-field">
            <span>区域</span>
            <select :value="state.zoneId ?? ''" @change="setZone((($event.target as HTMLSelectElement).value || null))">
              <option value="">整个场所</option>
              <option v-for="zone in bundle.zones" :key="zone.zone_id" :value="zone.zone_id">{{ zone.display_name }}</option>
            </select>
          </label>
        </div>
        <p class="pa-fine">
          「整个场所」不会把区域级规则读成场所结论；区域级规则只在指定该区域时生效。
        </p>
      </section>

      <section class="pa-block pa-answer">
        <h2>判断</h2>
        <template v-if="state.answer">
          <p class="pa-effect" :data-effect="state.answer.normative_result.effect">
            {{ state.answer.normative_result.summary }}
          </p>
          <p class="pa-fine">判定状态：{{ state.answer.normative_result.status }} · 生效范围：{{ state.answer.scope_summary.scope_level }}</p>
          <p v-if="state.answer.condition_evaluation.missing_inputs.length" class="pa-warn">
            缺少输入：{{ state.answer.condition_evaluation.missing_inputs.join("、") }} —— 未知不等于允许。
          </p>
          <ul v-if="state.answer.condition_evaluation.unmet.length" class="pa-list-plain">
            <li v-for="item in state.answer.condition_evaluation.unmet" :key="`${item.rule_id}-${item.condition_type}`">
              未满足：{{ conditionLabel(item.condition_type) }}（规则 {{ item.rule_id.slice(0, 8) }}）
            </li>
          </ul>
          <div class="pa-why">
            <h3>为什么</h3>
            <ol>
              <li v-for="step in state.answer.explanation_items" :key="step.key">
                <strong>{{ step.title }}</strong>：{{ step.detail }}
              </li>
            </ol>
          </div>
          <ul v-if="state.answer.next_actions.length" class="pa-list-plain">
            <li v-for="action in state.answer.next_actions" :key="action">{{ action }}</li>
          </ul>
          <p v-for="entry in state.answer.evidence_state.rules" :key="entry.rule_id" class="pa-provenance">
            {{ entry.provenance_statement }}
          </p>
        </template>
        <p v-else class="pa-note">
          未指定动物语境，因此不给出个体结论。以下是该场所已发布的规则本身 —— 规则不等于现场事实。
        </p>
      </section>

      <section class="pa-block">
        <h2>规则</h2>
        <p v-if="bundle.rules.length === 0" class="pa-empty">该场所尚无已发布规则。没有规则不等于允许进入。</p>
        <div v-for="rule in placeRules" :key="rule.id" class="pa-rule">
          <p class="pa-rule-head">
            <span class="pa-tag">{{ scopeLabel(rule.animal_scope) }}</span>
            <span class="pa-tag">{{ actionLabel(rule.action) }}</span>
            <span class="pa-tag pa-tag-effect" :data-effect="rule.effect">{{ effectLabel(rule.effect) }}</span>
            <span class="pa-tag">全场所</span>
          </p>
          <p v-if="(rule.conditions ?? []).length" class="pa-rule-conditions">
            条件：{{ (rule.conditions ?? []).map((condition) => conditionLabel(condition.condition_type)).join(" · ") }}
          </p>
          <p class="pa-rule-meta">
            {{ rule.rule_layer ?? "层级未记录" }}<template v-if="rule.mandatory_level"> · {{ rule.mandatory_level }}</template>
            · 生效 {{ formatTimestamp(rule.effective_from) }} → {{ formatTimestamp(rule.effective_to) }}
            · 最后核验 {{ formatTimestamp(rule.last_verified_at) }}
          </p>
          <p v-if="sourceOf(rule.source_id)" class="pa-rule-source">
            来源：{{ sourceOf(rule.source_id)?.title }}（{{ sourceTypeLabel(sourceOf(rule.source_id)?.source_type) }}，
            {{ directnessLabel(sourceOf(rule.source_id)?.directness) }}，检索于 {{ formatTimestamp(sourceOf(rule.source_id)?.retrieved_at) }}）
            <a v-if="sourceOf(rule.source_id)?.url" :href="sourceOf(rule.source_id)?.url ?? '#'" target="_blank" rel="noopener noreferrer">打开来源</a>
          </p>
        </div>

        <div v-for="group in zoneGroups" :key="group.zoneId" class="pa-zone-group">
          <h3>区域：{{ group.zoneName }}</h3>
          <div v-for="rule in group.rules" :key="rule.id" class="pa-rule">
            <p class="pa-rule-head">
              <span class="pa-tag">{{ scopeLabel(rule.animal_scope) }}</span>
              <span class="pa-tag">{{ actionLabel(rule.action) }}</span>
              <span class="pa-tag pa-tag-effect" :data-effect="rule.effect">{{ effectLabel(rule.effect) }}</span>
              <span class="pa-tag">{{ group.zoneName }}</span>
            </p>
            <p v-if="(rule.conditions ?? []).length" class="pa-rule-conditions">
              条件：{{ (rule.conditions ?? []).map((condition) => conditionLabel(condition.condition_type)).join(" · ") }}
            </p>
            <p class="pa-rule-meta">
              {{ rule.rule_layer ?? "层级未记录" }} · 生效 {{ formatTimestamp(rule.effective_from) }} →
              {{ formatTimestamp(rule.effective_to) }}
            </p>
          </div>
        </div>
      </section>

      <section class="pa-block">
        <h2>现场事实</h2>
        <p v-if="bundle.reality.length === 0" class="pa-empty">
          该场所暂无已发布的现场记录。没有记录不等于从来没有动物出现，也不等于不允许。
        </p>
        <article v-for="record in bundle.reality" :key="record.reality_id" class="pa-reality">
          <p class="pa-reality-head">
            {{ record.summary || record.fact_type }}
            <span class="pa-tag">{{ freshnessLabel(record.freshness) }}</span>
          </p>
          <p class="pa-rule-meta">
            观察于 {{ formatTimestamp(record.observed_at) }} · 区域 {{ zoneName(record.zone_id) }} ·
            核验 {{ formatTimestamp(record.verified_at) }} · 来源 {{ record.source_id?.slice(0, 8) ?? "未记录" }}
          </p>
        </article>
      </section>

      <section v-if="(bundle?.facilities ?? []).length" class="pa-block">
        <h2>设施</h2>
        <ul class="pa-list-plain">
          <li v-for="facility in (bundle?.facilities ?? [])" :key="facility.facility_id">
            {{ facility.facility_type }} · 用途 {{ facility.purpose }} · 区域 {{ zoneName(facility.zone_id) }}
            <template v-if="facility.notes"> · {{ facility.notes }}</template>
          </li>
        </ul>
      </section>

      <section class="pa-block">
        <h2>来源与证据</h2>
        <div v-for="source in citedSources" :key="source.source_id" class="pa-source">
          <p class="pa-source-title">{{ source.title }}</p>
          <p class="pa-rule-meta">
            {{ sourceTypeLabel(source.source_type) }} · {{ directnessLabel(source.directness) }} ·
            发布主体 {{ source.issuer ?? "未记录" }} · 发布 {{ formatTimestamp(source.issued_at) }} ·
            检索 {{ formatTimestamp(source.retrieved_at) }} · 权利 {{ source.rights ?? "未标注" }}
          </p>
          <a v-if="source.url" :href="source.url" target="_blank" rel="noopener noreferrer">打开来源</a>
        </div>
        <div v-for="evidence in bundle.evidence" :key="evidence.evidence_id" class="pa-evidence">
          <p>“{{ evidence.excerpt ?? "（未收录摘录）" }}”</p>
          <p class="pa-rule-meta">采集于 {{ formatTimestamp(evidence.captured_at) }}</p>
        </div>
      </section>
    </template>
  </section>
</template>

<style scoped>
.pa-page { display: flex; flex-direction: column; gap: 20px; }
.pa-identity h1 { font-size: 24px; margin: 4px 0 6px; }
.pa-eyebrow { font-size: 12px; letter-spacing: 0.1em; color: var(--pa-color-accent); }
.pa-alias, .pa-note, .pa-empty, .pa-fine { font-size: 13px; color: var(--pa-color-text-muted); line-height: 1.7; }
.pa-meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px 16px; margin: 12px 0; }
.pa-meta dt { font-size: 11px; color: var(--pa-color-text-muted); }
.pa-meta dd { font-size: 13px; margin: 2px 0 0; }
.pa-place-actions, .pa-controls { display: flex; flex-wrap: wrap; gap: 8px; }
.pa-secondary { padding: 8px 12px; font-size: 13px; border: 1px solid var(--pa-color-border-subtle); background: var(--pa-color-bg-surface); border-radius: 3px; }
.pa-block { border-top: 1px solid var(--pa-color-border-subtle); padding-top: 14px; }
.pa-block h2 { font-size: 14px; margin-bottom: 10px; letter-spacing: 0.02em; }
.pa-field { display: flex; flex-direction: column; gap: 4px; font-size: 11px; color: var(--pa-color-text-muted); }
.pa-field select { padding: 8px; font-size: 13px; border: 1px solid var(--pa-color-border-subtle); border-radius: 3px; background: var(--pa-color-bg-surface); }
.pa-effect { font-size: 17px; line-height: 1.55; margin-bottom: 6px; }
.pa-effect[data-effect="prohibited"] { color: var(--pa-color-status-restricted); }
.pa-effect[data-effect="allowed"] { color: var(--pa-color-accent); }
.pa-effect[data-effect="unknown"] { color: var(--pa-color-status-conditional); }
.pa-list-plain { list-style: none; padding: 0; margin: 8px 0; font-size: 13px; line-height: 1.8; }
.pa-list-plain li { border-bottom: 1px dotted var(--pa-color-border-subtle); padding: 4px 0; }
.pa-why { margin: 12px 0; }
.pa-why h3 { font-size: 12px; color: var(--pa-color-text-muted); }
.pa-why ol { margin: 6px 0 0; padding-left: 18px; font-size: 13px; line-height: 1.8; }
.pa-provenance { font-size: 12px; color: var(--pa-color-text-muted); margin-top: 6px; }
.pa-rule { padding: 10px 0; border-bottom: 1px solid var(--pa-color-border-subtle); }
.pa-rule-head { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 4px; }
.pa-tag { font-size: 11px; padding: 2px 6px; border: 1px solid var(--pa-color-border-subtle); border-radius: 2px; color: var(--pa-color-text-muted); }
.pa-tag-effect[data-effect="prohibited"] { color: var(--pa-color-status-restricted); border-color: var(--pa-color-border-strong); }
.pa-tag-effect[data-effect="allowed"] { color: var(--pa-color-accent); border-color: var(--pa-color-status-allowed-bg); }
.pa-tag-effect[data-effect="conditional"] { color: var(--pa-color-status-conditional); border-color: var(--pa-color-status-conditional-bg); }
.pa-rule-conditions, .pa-rule-meta, .pa-rule-source { font-size: 12px; color: var(--pa-color-text-muted); line-height: 1.7; }
.pa-zone-group { margin-top: 12px; }
.pa-zone-group h3 { font-size: 13px; margin-bottom: 6px; }
.pa-reality { padding: 10px 0; border-bottom: 1px solid var(--pa-color-border-subtle); }
.pa-reality-head { font-size: 14px; display: flex; gap: 8px; align-items: center; }
.pa-source, .pa-evidence { padding: 8px 0; border-bottom: 1px solid var(--pa-color-border-subtle); }
.pa-source-title { font-size: 14px; }
.pa-warn { margin: 8px 0; color: var(--pa-color-status-conditional); background: var(--pa-color-status-conditional-bg); padding: 8px 10px; border-radius: 3px; font-size: 13px; }
</style>


