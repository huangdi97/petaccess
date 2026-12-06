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
    meta: { title: "发现" },
  },
  {
    path: "/spaces",
    name: "spaces",
    component: () => import("./views/StaticSpacesView.vue"),
    meta: { title: "空间" },
  },
  {
    path: "/place/:id",
    name: "place",
    component: () => import("./views/StaticPlaceView.vue"),
    meta: { title: "场所" },
  },
  {
    path: "/records",
    name: "records",
    component: () => import("./views/StaticRecordsView.vue"),
    meta: { title: "记录" },
  },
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
 * Four tabs, not five: the bar answers "where can I go", not "what can I set up".
 * A pet profile is a thing you configure once, so it lives inside 我的; recording
 * on site is a thing you do at the door, so it keeps its own tab.
 */
export const primaryTabs = [
  { name: "discovery", path: "/", label: "发现", icon: "search" },
  { name: "spaces", path: "/spaces", label: "空间", icon: "map" },
  { name: "records", path: "/records", label: "记录", icon: "document" },
  { name: "mine", path: "/mine", label: "我的", icon: "settings" },
] as const satisfies readonly { name: string; path: string; label: string; icon: IconName }[];
