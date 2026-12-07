/**
 * Static-mode entry point (`pnpm build:web:static`).
 *
 * Deliberately NOT a variant of main.ts: that entry binds the API client, the
 * session store and the JWT refresh path. Static mode must make zero requests to
 * a PetAccess server, so it has its own composition root and its own router.
 * Both entries share the design system, the component kit and the domain core.
 */
import { createApp } from "vue";
import { createRouter, createWebHashHistory } from "vue-router";
import StaticShell from "./StaticShell.vue";
import { staticRoutes } from "./router-static";
import { boot, runSearch, state } from "./store";
import "../styles.css";

const app = createApp(StaticShell);
const router = createRouter({
  history: createWebHashHistory(),
  routes: staticRoutes,
  scrollBehavior(_to, _from, saved) {
    return saved ?? { top: 0 };
  },
});

app.use(router);
app.mount("#app");
registerStaticWorker();

void boot().then(async () => {
  // The first query runs after boot so `store-state` never has to import an action.
  await runSearch(state.searchText, { keepText: true });
  // The runtime starts at the hash route the link carried in, if any.
  if (router.currentRoute.value.fullPath === "/") void router.replace("/");
});

/**
 * Progressive enhancement, not a requirement: the app is fully usable while the
 * worker installs (or forever, if the browser refuses). WeChat's in-app browser
 * commonly has no Cache API, so this must stay optional.
 */
function registerStaticWorker(): void {
  // The worker caches the build's own precache manifest; the page only registers it.
  if (!("serviceWorker" in navigator) || import.meta.env.DEV) return;
  const scope = import.meta.env.BASE_URL;
  void navigator.serviceWorker.register(`${scope}sw.js`, { scope }).catch(() => undefined);
}
