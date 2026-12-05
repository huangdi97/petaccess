<script setup lang="ts">
/** 数据：版本、覆盖、存储与更新策略 —— 全部如实呈现。 */
import { computed } from "vue";
import { state } from "../store";
import { formatTimestamp } from "../labels";

const manifest = computed(() => state.manifest);
const coverage = computed(() => manifest.value?.coverage_statistics ?? null);
const fixture = computed(() => manifest.value?.publication_status === "development_fixture");

function reload(): void {
  window.location.reload();
}
</script>

<template>
  <section class="pa-page">
    <header class="pa-page-head">
      <h1>数据与更新</h1>
      <p class="pa-lede">静态数据是版本化的快照。它不连接后端服务，也不代表城市实时状态。</p>
    </header>

    <section class="pa-block">
      <h2>当前数据包</h2>
      <dl class="pa-meta">
        <div>
          <dt>数据版本</dt>
          <dd>{{ manifest?.dataset_version ?? "未知" }}</dd>
        </div>
        <div>
          <dt>发布时间</dt>
          <dd>{{ formatTimestamp(manifest?.published_at) }}</dd>
        </div>
        <div>
          <dt>发布状态</dt>
          <dd>{{ manifest?.publication_status ?? "未知" }}</dd>
        </div>
        <div>
          <dt>最低客户端版本</dt>
          <dd>{{ manifest?.minimum_client_version ?? "未标注" }}</dd>
        </div>
        <div>
          <dt>上次检查更新</dt>
          <dd>{{ formatTimestamp(state.settings.data_last_checked_at) }}</dd>
        </div>
        <div>
          <dt>个人数据存储</dt>
          <dd>{{ state.storageKind }}</dd>
        </div>
      </dl>
      <p v-if="fixture" class="pa-warn">
        这是 development fixture（虚构测试数据）。它不是真实场所，也不是已审核的公共数据，
        因此不能用于任何真实出行判断。
      </p>
    </section>

    <section v-if="coverage" class="pa-block">
      <h2>覆盖情况</h2>
      <p class="pa-line">
        {{ coverage.cities }} 城市 · {{ coverage.places }} 场所（{{
          coverage.places_with_coordinates
        }}
        有坐标 / {{ coverage.places_without_coordinates }} 无坐标）· {{ coverage.rules }} 规则 ·
        {{ coverage.reality_records }} 现场记录 · {{ coverage.sources }} 来源
      </p>
      <ul class="pa-list">
        <li v-for="city in manifest?.supported_cities ?? []" :key="city.city_id">
          <div class="pa-row-static">
            <span>{{ city.display_name }}</span>
            <span class="pa-meta"
              >{{ city.place_count }} 场所 · {{ city.rule_count }} 规则 ·
              {{ city.reality_count }} 现场</span
            >
          </div>
        </li>
      </ul>
    </section>

    <section class="pa-block">
      <h2>更新策略（本构建的真实行为）</h2>
      <ul class="pa-plain">
        <li>本构建不执行任何自动联网数据更新；数据随应用一起发布。</li>
        <li>不会在后台轮询服务器，也不会因为服务器不可用而降级到别的数据源。</li>
        <li>数据包带 SHA-256 完整性清单；构建时若哈希不符，装配会直接失败而不是带着坏数据上线。</li>
        <li>远程增量更新、原子回滚与签名校验属于后续工作，尚未实现。</li>
      </ul>
      <div class="pa-actions">
        <button type="button" class="pa-secondary" @click="reload">重新加载已发布数据包</button>
      </div>
    </section>

    <section v-if="state.warnings.length" class="pa-block">
      <h2>运行提示</h2>
      <ul class="pa-plain">
        <li v-for="warning in state.warnings" :key="warning">{{ warning }}</li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.pa-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.pa-page-head h1 {
  font-size: 24px;
  margin-bottom: 6px;
}
.pa-lede,
.pa-meta,
.pa-line {
  font-size: 13px;
  color: var(--pa-color-text-muted);
  line-height: 1.7;
}
.pa-meta {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 10px 16px;
}
.pa-meta dt {
  font-size: 11px;
  color: var(--pa-color-text-muted);
}
.pa-meta dd {
  font-size: 13px;
  margin: 2px 0 0;
}
.pa-block {
  border-top: 1px solid var(--pa-color-border-subtle);
  padding-top: 14px;
}
.pa-block h2 {
  font-size: 14px;
  margin-bottom: 8px;
}
.pa-plain {
  font-size: 13px;
  line-height: 1.8;
  padding-left: 18px;
  color: var(--pa-color-text-primary);
}
.pa-list {
  list-style: none;
  margin: 8px 0 0;
  padding: 0;
}
.pa-row-static {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 0;
  border-bottom: 1px solid var(--pa-color-border-subtle);
  font-size: 14px;
}
.pa-warn {
  margin: 10px 0;
  color: var(--pa-color-status-conditional);
  background: var(--pa-color-status-conditional-bg);
  padding: 8px 10px;
  border-radius: 3px;
  font-size: 13px;
  line-height: 1.6;
}
.pa-actions {
  margin-top: 10px;
}
.pa-secondary {
  padding: 9px 14px;
  font-size: 13px;
  border: 1px solid var(--pa-color-border-subtle);
  background: var(--pa-color-bg-surface);
  border-radius: 3px;
}
</style>
