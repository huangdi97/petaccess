import type { RouteRecordRaw } from "vue-router";
import type { IconName } from "@petaccess/design-tokens";

/**
 * Static-mode routes. The IA is 发现 / 空间 / 记录 / 宠物 / 我的, authorised for the
 * R1 static channel by ADR-036 (see docs/architecture/STATIC_LOCAL_MVP_R1.md);
 * the Connected consumer keeps its frozen 首页 / 地图 / 贡献 / 我的 shell.
 *
 * Hash history on purpose: a static host configured without rewrite rules still
 * serves deep links, and subpath deployments keep working.
 */
export const staticRoutes: RouteRecordRaw[] = [
  {
    path: "/",
    name: "discovery",
    component: () => import("./views/StaticDiscoveryView.vue"),
    meta: { title: "首页" },
  },
  {
    path: "/spaces",
    name: "spaces",
    component: () => import("./views/StaticSpacesView.vue"),
    meta: { title: "场所" },
  },
  {
    path: "/place/:id",
    name: "place",
    component: () => import("./views/StaticPlaceView.vue"),
    meta: { title: "场所" },
  },
  {
    path: "/map",
    name: "map",
    component: () => import("./views/StaticMapView.vue"),
    meta: { title: "地图" },
  },
  {
    path: "/contribute",
    name: "contribute",
    component: () => import("./views/StaticRecordsView.vue"),
    meta: { title: "贡献" },
  },
  // The old address keeps working: bookmarks and shared links outlive a rename.
  { path: "/records", redirect: { name: "contribute" } },
  {
    path: "/pets",
    name: "pets",
    component: () => import("./views/StaticPetsView.vue"),
    meta: { title: "宠物" },
  },
  {
    path: "/mine",
    name: "mine",
    component: () => import("./views/StaticMineView.vue"),
    meta: { title: "我的" },
  },
  {
    path: "/data",
    name: "data",
    component: () => import("./views/StaticDataView.vue"),
    meta: { title: "数据" },
  },
  {
    path: "/terms",
    name: "terms",
    component: () => import("./views/StaticTermsView.vue"),
    meta: { title: "用户协议" },
  },
  {
    path: "/privacy",
    name: "privacy",
    component: () => import("./views/StaticPrivacyView.vue"),
    meta: { title: "隐私" },
  },
  {
    path: "/about",
    name: "about",
    component: () => import("./views/StaticAboutView.vue"),
    meta: { title: "方法说明" },
  },
  {
    path: "/:pathMatch(.*)*",
    name: "not-found",
    component: () => import("./views/StaticNotFoundView.vue"),
    meta: { title: "页面不存在" },
  },
];

/**
 * Four tabs, not five, and each names what it holds: 搜索 finds one place, 场所 browses
 * them all, 我的记录 keeps what you saw yourself. A pet profile is configured once, so it lives inside 我的; recording
 * on site is a thing you do at the door, so it keeps its own tab.
 */
export const primaryTabs = [
  { name: "discovery", path: "/", label: "首页", icon: "home" },
  { name: "map", path: "/map", label: "地图", icon: "map" },
  { name: "contribute", path: "/contribute", label: "贡献", icon: "plus" },
  { name: "mine", path: "/mine", label: "我的", icon: "user" },
] as const satisfies readonly { name: string; path: string; label: string; icon: IconName }[];
