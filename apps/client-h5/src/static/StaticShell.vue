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
import PaIcon from "../components/ui/PaIcon.vue";
import { state, notify } from "./store";

const route = useRoute();
const router = useRouter();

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
    <aside class="pa-static-side" aria-label="侧栏">
      <div class="pa-static-brand" @click="go('/')">
        <span class="pa-static-brand-mark" aria-hidden="true">PA</span>
        <span class="pa-static-brand-text">
          <strong>PetAccess</strong>
          <small>城市动物准入与共处信息</small>
        </span>
      </div>
      <nav class="pa-static-side-nav" aria-label="主导航（桌面）">
        <button
          v-for="tab in primaryTabs"
          :key="tab.name"
          type="button"
          class="pa-static-side-link"
          :class="{ 'is-active': route.path === tab.path || route.path.startsWith(`${tab.path}/`) }"
          :aria-current="route.path === tab.path ? 'page' : undefined"
          @click="go(tab.path)"
        >
          <PaIcon :name="tab.icon" size="sm" />
          {{ tab.label }}
        </button>
      </nav>
      <div class="pa-static-side-meta">
        <button type="button" class="pa-link" @click="go('/terms')">用户协议</button>
        <span>{{ cityName }}</span>
        <span :data-fixture="isFixture"
          >{{ datasetLabel }}<template v-if="isFixture"> · 测试数据</template></span
        >
      </div>
    </aside>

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

    <nav class="pa-static-tabbar" aria-label="主导航">
      <button
        v-for="tab in primaryTabs"
        :key="tab.name"
        type="button"
        class="pa-static-tab"
        :class="{ 'is-active': route.path === tab.path }"
        :aria-current="route.path === tab.path ? 'page' : undefined"
        @click="go(tab.path)"
      >
        <PaIcon :name="tab.icon" size="sm" />
        <span>{{ tab.label }}</span>
      </button>
    </nav>

    <footer class="pa-static-footer">
      <span class="pa-static-version">{{ datasetLabel }} · {{ cityName }}</span>
      <span class="pa-static-version">规则与来源随数据包更新，不发变更推送。</span>
    </footer>

    <div v-if="state.toast" class="pa-static-toast" role="status" @click="notify(null)">
      {{ state.toast }}
    </div>
  </div>
</template>

<style scoped src="./StaticShell.css"></style>
