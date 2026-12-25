import type { RouteRecordRaw } from "vue-router";
import type { IconName } from "@petaccess/design-tokens";

/**
 * The mobile shell links to 首页 / 地图 / 贡献 / 我的. The desktop sidebar
 * also has a search entry. See ADR-037 for the scope of the demo map.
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
    component: () => import("./views/VisitView.vue"),
    meta: { title: "贡献" },
  },
  {
    path: "/archive",
    name: "archive",
    component: () => import("./views/StaticRecordsView.vue"),
    meta: { title: "旧版记录" },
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
    path: "/search",
    redirect: { name: "spaces" },
  },
  {
    path: "/messages",
    name: "messages",
    component: () => import("./views/StaticMessagesView.vue"),
    meta: { title: "消息" },
  },
  {
    path: "/review",
    name: "review",
    component: () => import("./views/StaticReviewView.vue"),
    meta: { title: "模拟审核台" },
  },
  {
    path: "/claim",
    name: "claim",
    component: () => import("./views/StaticClaimView.vue"),
    meta: { title: "管理方认领与声明" },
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
 * The prototype's five top-level tabs: 探索 / 搜索 / 地图 / 贡献 / 我的.
 * They are the same on the desktop header and the mobile bottom bar.
 */
export const primaryTabs = [
  { name: "discovery", path: "/", label: "探索", icon: "home" },
  { name: "spaces", path: "/spaces", label: "搜索", icon: "search" },
  { name: "map", path: "/map", label: "地图", icon: "map" },
  { name: "contribute", path: "/contribute", label: "贡献", icon: "plus" },
  { name: "mine", path: "/mine", label: "我的", icon: "user" },
] as const satisfies readonly { name: string; path: string; label: string; icon: IconName }[];
