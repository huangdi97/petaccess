<script setup lang="ts">
/**
 * Static-mode shell: navigation, honest data badge, toasts.
 *
 * The header states the dataset version and publication status on every screen.
 * A reader is entitled to know whether what they are looking at is reviewed
 * public data or a development fixture, without opening a settings page.
 */
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { primaryTabs } from "./router-static";
import { state, notify } from "./store";

const route = useRoute();
const router = useRouter();

const isTab = computed(() => primaryTabs.some((tab) => tab.path === route.path));
const datasetLabel = computed(() => {
  if (!state.manifest) return "数据加载中";
  return `数据版本 ${state.manifest.dataset_version}`;
});
const isFixture = computed(() => state.manifest?.publication_status === "development_fixture");
const cityName = computed(
  () => state.cities.find((city) => city.city_id === state.cityId)?.display_name ?? "未选择城市",
);

function go(path: string): void {
  void router.push(path);
}
</script>

<template>
  <div class="pa-static-shell">
    <header class="pa-static-header">
      <div class="pa-static-brand" @click="go('/')">
        <span class="pa-static-brand-mark" aria-hidden="true">PA</span>
        <span class="pa-static-brand-text">
          <strong>PetAccess</strong>
          <small>城市动物准入与共处信息</small>
        </span>
      </div>
      <div class="pa-static-header-meta">
        <span class="pa-static-city">{{ cityName }}</span>
        <span class="pa-static-dataset" :data-fixture="isFixture">
          {{ datasetLabel }}<template v-if="isFixture"> · 测试数据</template>
        </span>
      </div>
    </header>

    <div v-if="isFixture" class="pa-static-fixture-banner" role="status">
      当前展示的是虚构测试数据（development fixture），不代表任何真实场所。真实公共数据尚未发布。
    </div>

    <main class="pa-static-main">
      <div v-if="state.booting" class="pa-static-boot">正在加载本地数据…</div>
      <div v-else-if="state.fatalError" class="pa-static-boot pa-static-boot-error">
        <strong>数据包加载失败</strong>
        <p>{{ state.fatalError }}</p>
        <p>
          核心功能依赖随应用一起发布的静态数据包。请检查部署是否包含
          <code>data/manifest.json</code>。
        </p>
      </div>
      <router-view v-else />
    </main>

    <nav v-if="isTab" class="pa-static-tabbar" aria-label="主导航">
      <button
        v-for="tab in primaryTabs"
        :key="tab.name"
        type="button"
        class="pa-static-tab"
        :class="{ 'is-active': route.path === tab.path }"
        :aria-current="route.path === tab.path ? 'page' : undefined"
        @click="go(tab.path)"
      >
        {{ tab.label }}
      </button>
    </nav>

    <footer class="pa-static-footer">
      <button type="button" class="pa-static-link" @click="go('/data')">数据与更新</button>
      <button type="button" class="pa-static-link" @click="go('/privacy')">隐私</button>
      <button type="button" class="pa-static-link" @click="go('/about')">方法说明</button>
    </footer>

    <div v-if="state.toast" class="pa-static-toast" role="status" @click="notify(null)">
      {{ state.toast }}
    </div>
  </div>
</template>

<style scoped>
.pa-static-shell {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--pa-color-bg-app);
  color: var(--pa-color-text-primary);
}
.pa-static-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--pa-color-border-subtle);
  background: var(--pa-color-bg-app);
  position: sticky;
  top: 0;
  z-index: 20;
}
.pa-static-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}
.pa-static-brand-mark {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border: 1px solid var(--pa-color-accent);
  border-radius: 3px;
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--pa-color-accent);
}
.pa-static-brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}
.pa-static-brand-text strong {
  font-size: 15px;
  letter-spacing: 0.01em;
}
.pa-static-brand-text small {
  font-size: 11px;
  color: var(--pa-color-text-muted);
}
.pa-static-header-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  font-size: 11px;
  color: var(--pa-color-text-muted);
}
.pa-static-dataset[data-fixture="true"] {
  color: var(--pa-color-status-conditional);
}
.pa-static-fixture-banner {
  padding: 8px 18px;
  font-size: 12px;
  line-height: 1.5;
  background: var(--pa-color-status-conditional-bg);
  color: var(--pa-color-status-conditional);
  border-bottom: 1px solid var(--pa-color-border-warm);
}
.pa-static-main {
  flex: 1;
  width: 100%;
  max-width: 920px;
  margin: 0 auto;
  padding: 18px 18px 96px;
}
.pa-static-boot {
  padding: 48px 0;
  text-align: center;
  color: var(--pa-color-text-muted);
}
.pa-static-boot-error {
  color: var(--pa-color-status-restricted);
}
.pa-static-boot-error p {
  margin-top: 8px;
  font-size: 13px;
}
.pa-static-tabbar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 30;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  border-top: 1px solid var(--pa-color-border-subtle);
  background: var(--pa-color-bg-app);
  backdrop-filter: blur(8px);
  padding-bottom: env(safe-area-inset-bottom, 0);
}
.pa-static-tab {
  appearance: none;
  border: 0;
  background: none;
  padding: 12px 4px 14px;
  font-size: 13px;
  color: var(--pa-color-text-muted);
  cursor: pointer;
}
.pa-static-tab.is-active {
  color: var(--pa-color-accent);
  font-weight: 600;
}
.pa-static-footer {
  display: flex;
  gap: 18px;
  justify-content: center;
  padding: 20px 18px 90px;
}
.pa-static-link {
  appearance: none;
  border: 0;
  background: none;
  font-size: 12px;
  color: var(--pa-color-text-muted);
  cursor: pointer;
}
.pa-static-toast {
  position: fixed;
  left: 50%;
  bottom: 84px;
  transform: translateX(-50%);
  background: var(--pa-color-text-primary);
  color: var(--pa-color-bg-app);
  font-size: 13px;
  padding: 9px 16px;
  border-radius: 4px;
  z-index: 40;
}
@media (min-width: 900px) {
  .pa-static-tabbar {
    display: none;
  }
  .pa-static-main {
    padding-bottom: 40px;
  }
  .pa-static-footer {
    padding-bottom: 40px;
  }
}
</style>
