import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { state, randomId, getRuntime } from "../store";
import { visitKinds, fact, leads, issue, newVisit, type Visit } from "@petaccess/storage-adapters";
import { channel, save, send, type Photo } from "../visits";

export function useJournal() {
  const route = useRoute(),
    city = ref(state.catalog),
    v = ref(newVisit(randomId(), "", ""));
  const history = ref(false),
    preview = ref(false),
    consent = ref(false),
    allow = ref(false),
    busy = ref(false),
    message = ref(""),
    photo = ref<Photo | null>(null);
  const shown = computed(() => v.value.facts.filter((i) => i.include));
  const title = (visit: Visit) =>
    city.value?.places.find((p) => p.place_id === visit.place)?.display_name ||
    visit.name ||
    visit.place ||
    "未指定地点";
  const month = computed({
    get: () => v.value.date.slice(0, 7),
    set: (x: string) => (v.value.date = x ? x + "-01" : ""),
  });
  function reset() {
    preview.value = false;
    consent.value = allow.value = false;
    photo.value = null;
    message.value = "";
  }
  function add(kind = "presence") {
    const f = fact(randomId(), kind);
    if (kind === "presence") f.origin = "亲眼看到";
    v.value.facts.push(f);
    return f;
  }
  function changePlace() {
    reset();
    v.value.name = "";
    v.value.facts = [];
    add(v.value.place ? "presence" : "new");
  }
  async function start() {
    reset();
    history.value = route.query.tab === "mine";
    const q = route.query,
      lead = leads.find((l) => l.id === q.lead);
    const id = lead
      ? "shenzhen"
      : state.bundle?.place.place_id === q.place && q.place
        ? state.bundle.place.city_id
        : state.cityId;
    if (!id) return;
    const current = newVisit(randomId(), id, state.manifest?.dataset_version || "");
    v.value = current;
    const next = await getRuntime().publicRepository.loadCity(id);
    if (v.value.id !== current.id) return;
    city.value = next ?? null;
    current.place = city.value?.places.find((p) => p.place_id === q.place)?.place_id ?? "";
    if (lead) {
      current.name = lead.name + " · " + lead.site;
      Object.assign(add("new"), { answer: "餐厅", source: lead.url, origin: "公开公告" });
    } else {
      const f = add(visitKinds.find((k) => k.key === q.kind)?.key || "presence");
      if (current.place) {
        f.target =
          typeof q.target === "string" && /^[a-z0-9-]{1,100}$/i.test(q.target) ? q.target : "";
        f.zone =
          city.value?.zones.find((z) => z.zone_id === q.zone && z.place_id === current.place)
            ?.zone_id || "";
      }
    }
  }
  watch(() => [route.fullPath, state.cityId], start, { immediate: true });
  async function edit(old: Visit, sent: boolean) {
    reset();
    city.value = (await getRuntime().publicRepository.loadCity(old.city)) ?? null;
    v.value = JSON.parse(JSON.stringify(old));
    if (sent) v.value.revision++;
    history.value = false;
  }
  async function run(task: () => Promise<unknown>, notice = "") {
    if (busy.value) return;
    busy.value = true;
    message.value = "";
    try {
      await task();
      message.value = notice;
    } catch (e) {
      message.value = e instanceof Error ? e.message : "操作未完成，请重试";
    } finally {
      busy.value = false;
    }
  }
  function review() {
    message.value = issue(v.value, true);
    if (!message.value) {
      preview.value = true;
      window.scrollTo(0, 0);
    }
  }
  async function finish(local: boolean) {
    const x = v.value;
    if (!local && !consent.value) return;
    await run(
      async () => {
        if (local) await save(x);
        else await send(x, allow.value, photo.value, !channel);
        reset();
        history.value = true;
      },
      local
        ? "已保存到本机，可继续编辑"
        : channel
          ? "本机审核台已收到，等待人工核查"
          : "已生成文件，尚未送达。请自行转交给维护者。",
    );
  }
  return {
    history,
    preview,
    consent,
    allow,
    busy,
    message,
    photo,
    shown,
    title,
    month,
    reset,
    add,
    changePlace,
    start,
    edit,
    run,
    review,
    finish,
    city,
    v,
  };
}
