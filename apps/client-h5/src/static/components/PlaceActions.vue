<script setup lang="ts">
import { useRouter } from "vue-router";
import PaIcon from "../../components/ui/PaIcon.vue";
import type { PlaceBundle } from "../runtime";
import { shareLink } from "../share";
import { state, isFavorite, notify, toggleFavorite } from "../store";
import { isFollowed, toggleFollow } from "../follows";

const props = defineProps<{ place: PlaceBundle["place"] }>();
const router = useRouter();
async function share(copyOnly: boolean) {
  const href = router.resolve({ name: "place", params: { id: props.place.place_id } }).href;
  const url = new URL(href, window.location.href);
  url.search = "";
  const outcome = await shareLink({
    title: props.place.display_name,
    text: "查看场所规则与现场",
    url: url.href,
    copyOnly,
  });
  if (outcome === "copied") notify("已复制场所链接");
  if (outcome === "failed") notify("暂时无法分享，请手动复制场所链接");
}
</script>

<template>
  <div class="place-actions">
    <button
      type="button"
      class="pa-secondary"
      :aria-pressed="isFavorite(place.place_id)"
      @click="toggleFavorite(place.place_id)"
    >
      <PaIcon :name="isFavorite(place.place_id) ? 'check' : 'flag'" size="sm" />
      {{ isFavorite(place.place_id) ? "已收藏" : "收藏" }}
    </button>
    <details>
      <summary class="pa-secondary">分享</summary>
      <div class="share-options">
        <button type="button" @click="share(false)">分享场所</button>
        <button type="button" @click="share(true)">复制链接</button>
      </div>
    </details>
    <button
      type="button"
      class="pa-secondary"
      :aria-pressed="isFollowed(place.place_id)"
      @click="
        notify(toggleFollow(place.place_id) ? '已关注，最新现场会出现在消息中心' : '已取消关注')
      "
    >
      <PaIcon :name="isFollowed(place.place_id) ? 'check' : 'bell'" size="sm" />
      {{ isFollowed(place.place_id) ? "已关注" : "关注" }}
    </button>
    <button
      type="button"
      class="pa-primary"
      @click="
        router.push({
          path: '/contribute',
          query: { place: place.place_id, zone: state.zoneId || undefined },
        })
      "
    >
      <PaIcon name="plus" size="sm" />我要贡献
    </button>
  </div>
</template>

<style scoped>
.place-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
}
.place-actions details {
  position: relative;
}
.place-actions summary::-webkit-details-marker {
  display: none;
}
.place-actions :is(button, summary) {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  min-height: 44px;
  padding: 0 12px;
  gap: 4px;
  font-size: 14px;
  white-space: nowrap;
  width: auto;
}
.place-actions > .pa-primary {
  background: var(--pa-color-accent);
  color: var(--pa-color-text-inverse);
  border: none;
  border-radius: 10px;
}
.share-options {
  position: absolute;
  top: calc(100% + 4px);
  z-index: 3;
  border: 1px solid var(--pa-color-border);
  background: var(--pa-color-bg-surface);
  border-radius: 12px;
  padding: 4px;
}
.share-options button {
  color: var(--pa-color-accent);
  background: transparent;
  border: none;
}
.share-options button:hover {
  background: var(--pa-color-accent-weak);
}
@media (max-width: 720px) {
  .place-actions {
    margin-top: 12px;
  }
  .place-actions > button:last-child {
    flex: 1;
  }
  .place-actions :is(button, summary) {
    padding-inline: 8px;
  }
}
</style>
