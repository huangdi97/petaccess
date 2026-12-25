<script setup lang="ts">
/**
 * Static-mode shell — mirrors the interactive prototype:
 * header with brand · city button · five tabs · three round icons,
 * the same five tabs in the mobile bottom bar, and the two-part footer.
 *
 * The dataset version and the fixture status stay visible on every screen:
 * a reader is entitled to know whether this is reviewed public data or a
 * development fixture, without opening a settings page.
 */
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { primaryTabs } from "./router-static";
import PaIcon from "../components/ui/PaIcon.vue";
import { state, notify, setCity } from "./store";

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

const pickerOpen = ref(false);
const pendingCity = ref<string | null>(null);

const cityNotes: Record<string, string> = {
  demo: "虚构场所演示",
  shenzhen: "待核实餐厅名录",
};
function noteOf(cityId: string): string {
  return cityNotes[cityId] ?? "已发布数据";
}

function go(path: string): void {
  void router.push(path);
}
function isActive(path: string): boolean {
  return route.path === path || route.path.startsWith(`${path}/`);
}
function openPicker(): void {
  pendingCity.value = state.cityId;
  pickerOpen.value = true;
}
async function confirmCity(): Promise<void> {
  const next = pendingCity.value;
  pickerOpen.value = false;
  if (!next || next === state.cityId) return;
  await setCity(next);
  notify("已切换城市");
}
</script>

<template>
  <div class="pa-static-shell">
    <header class="pa-static-header">
      <button type="button" class="pa-static-brand" @click="go('/')">
        <PaIcon name="location" :size="27" />
        <span class="pa-static-brand-text">
          <strong>PetAccess</strong>
        </span>
      </button>

      <button
        type="button"
        class="pa-static-city"
        :aria-label="`当前城市 ${cityName}，点击切换`"
        @click="openPicker"
      >
        {{ cityName }}
      </button>

      <nav class="pa-static-topnav" aria-label="主导航（桌面）">
        <button
          v-for="tab in primaryTabs"
          :key="tab.name"
          type="button"
          class="pa-static-toplink"
          :class="{ 'is-active': isActive(tab.path) }"
          :aria-current="isActive(tab.path) ? 'page' : undefined"
          @click="go(tab.path)"
        >
          {{ tab.label }}
        </button>
      </nav>

      <div class="pa-static-icons">
        <button type="button" class="pa-static-round" aria-label="原型说明" @click="go('/about')">
          <PaIcon name="info" :size="18" />
        </button>
        <button type="button" class="pa-static-round" aria-label="消息" @click="go('/messages')">
          <PaIcon name="bell" :size="18" />
        </button>
        <button
          type="button"
          class="pa-static-round pa-static-avatar"
          aria-label="我的空间"
          @click="go('/mine')"
        >
          <PaIcon name="user" :size="18" />
        </button>
      </div>

      <button
        class="pa-static-header-meta"
        type="button"
        :data-fixture="isFixture"
        @click="go('/data')"
      >
        <span>{{ datasetLabel }}</span>
      </button>
    </header>

    <button v-if="isFixture" type="button" class="pa-static-fixture-banner" @click="go('/data')">
      <PaIcon name="info" :size="15" />虚构测试数据，仅供体验<span>查看数据版本</span>
    </button>

    <main
      class="pa-static-main"
      :class="{ 'is-wide': ['discovery', 'spaces', 'map', 'place'].includes(String(route.name)) }"
    >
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
        :class="{ 'is-active': isActive(tab.path) }"
        :aria-current="isActive(tab.path) ? 'page' : undefined"
        @click="go(tab.path)"
      >
        <PaIcon :name="tab.icon" :size="20" />
        <span>{{ tab.label }}</span>
      </button>
    </nav>

    <footer class="pa-static-footer">
      <button type="button" class="pa-static-footer-link" @click="go('/about')">
        PetAccess · 交互原型，资料仅供演示
      </button>
      <button type="button" class="pa-static-footer-link" @click="go('/terms')">
        用户协议与隐私
      </button>
    </footer>

    <div
      v-if="pickerOpen"
      class="pa-static-dialog-veil"
      role="dialog"
      aria-modal="true"
      aria-label="选择城市"
      @click.self="pickerOpen = false"
    >
      <div class="pa-static-dialog" role="document">
        <h2>选择城市</h2>
        <button
          v-for="city in state.cities"
          :key="city.city_id"
          type="button"
          class="pa-static-city-option"
          :class="{ 'is-picked': pendingCity === city.city_id }"
          :aria-pressed="pendingCity === city.city_id"
          @click="pendingCity = city.city_id"
        >
          <strong>{{ city.display_name }}</strong>
          <span>{{ noteOf(city.city_id) }} · {{ city.place_count }} 个场所</span>
        </button>
        <p class="pa-static-dialog-note">
          演示城市为虚构内容，仅用于体验；深圳名录资料待核实，仅供查阅。
        </p>
        <div class="pa-static-dialog-actions">
          <button type="button" class="pa-static-btn" @click="pickerOpen = false">取消</button>
          <button type="button" class="pa-static-btn pa-static-btn-strong" @click="confirmCity">
            确认
          </button>
        </div>
      </div>
    </div>

    <div v-if="state.toast" class="pa-static-toast" role="status" @click="notify(null)">
      {{ state.toast }}
    </div>
  </div>
</template>

<style scoped src="./StaticShell.css"></style>
