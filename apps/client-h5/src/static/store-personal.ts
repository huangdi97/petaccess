/**
 * Personal-data actions: pets, preferences, favorites, observations, drafts and
 * the export/import/clear trio. Split from `store.ts` to stay inside the
 * engineering quality gate's per-file budget (ts>300 is a FAIL).
 */
import type {
  ContributionDraft,
  PersonalObservation,
  PetProfile,
  UserPreferences,
} from "@petaccess/storage-adapters";
import { readTermsAcceptance } from "./terms";
import {
  applySnapshot,
  getRuntime,
  notify,
  randomId,
  recomputeAnswer,
  state,
} from "./store-state.ts";
export async function setActivePet(petId: string | null): Promise<void> {
  state.activePetId = petId;
  state.settings = { ...state.settings, selected_pet_id: petId };
  await getRuntime().personal.saveSettings(state.settings);
  recomputeAnswer();
}

export async function savePet(pet: PetProfile): Promise<void> {
  await getRuntime().personal.savePet(pet);
  state.pets = await getRuntime().personal.listPets();
  if (!state.activePetId) await setActivePet(pet.id);
  recomputeAnswer();
  notify(state.pets.length === 1 ? "已保存宠物档案（仅本设备）" : "已保存");
}

export async function deletePet(id: string): Promise<void> {
  await getRuntime().personal.deletePet(id);
  state.pets = await getRuntime().personal.listPets();
  if (state.activePetId === id) await setActivePet(state.pets[0]?.id ?? null);
  recomputeAnswer();
  notify("已删除宠物档案");
}

export async function savePreferences(next: UserPreferences): Promise<void> {
  await getRuntime().personal.savePreferences(next);
  state.preferences = next;
  state.queryRole = next.query_role;
  recomputeAnswer();
  notify("偏好已保存在本设备");
}

export async function toggleFavorite(placeId: string): Promise<void> {
  const cityId = state.bundle?.place.city_id ?? state.cityId ?? "";
  const added = await getRuntime().personal.toggleFavorite(placeId, cityId);
  state.favorites = await getRuntime().personal.listFavorites();
  notify(added ? "已收藏" : "已取消收藏");
}

export function isFavorite(placeId: string): boolean {
  return state.favorites.some((favorite) => favorite.place_id === placeId);
}

export async function addObservation(input: {
  placeId?: string;
  factType: string;
  observedAt: string;
  note: string | null;
}): Promise<void> {
  const placeId = input.placeId ?? state.bundle?.place.place_id;
  if (!placeId) throw new Error("请先选择一个场所");
  const observation: PersonalObservation = {
    id: randomId(),
    place_id: placeId,
    city_id: state.bundle?.place.city_id ?? state.cityId ?? "",
    zone_id: state.zoneId,
    fact_type: input.factType,
    observed_at: input.observedAt,
    note: input.note,
    created_at: new Date().toISOString(),
  };
  await getRuntime().personal.saveObservation(observation);
  state.observations = await getRuntime().personal.listObservations();
  notify("已保存为本地观察（未公开）");
}

export async function deleteObservation(id: string): Promise<void> {
  await getRuntime().personal.deleteObservation(id);
  state.observations = await getRuntime().personal.listObservations();
}

export async function addDraft(input: {
  kind: ContributionDraft["kind"];
  fields: ContributionDraft["fields"];
  sourceUrl: string | null;
  observedAt: string | null;
  placeId?: string;
}): Promise<ContributionDraft> {
  const draft: ContributionDraft = {
    id: randomId(),
    kind: input.kind,
    place_id: input.placeId ?? state.bundle?.place.place_id ?? "",
    city_id: state.bundle?.place.city_id ?? state.cityId ?? "",
    fields: input.fields,
    source_url: input.sourceUrl,
    observed_at: input.observedAt,
    state: "SAVED_LOCAL",
    created_at: new Date().toISOString(),
    exported_at: null,
  };
  await getRuntime().personal.saveDraft(draft);
  state.drafts = await getRuntime().personal.listDrafts();
  notify("草稿已保存在本设备，尚未提交给任何人");
  return draft;
}

export async function deleteDraft(id: string): Promise<void> {
  await getRuntime().personal.deleteDraft(id);
  state.drafts = await getRuntime().personal.listDrafts();
}

export function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function exportPersonal(): Promise<void> {
  const text = await getRuntime().personal.exportAll();
  downloadText(`petaccess-personal-${new Date().toISOString().slice(0, 10)}.json`, text);
  state.lastExport = new Date().toISOString();
  notify("已导出本设备个人数据");
}

export async function exportObservationPackage(
  observationId: string,
  attachments: { filename: string; sha256: string; bytes: number; caption: string | null }[] = [],
): Promise<void> {
  const acceptance = readTermsAcceptance();
  if (!acceptance) {
    notify("提交前需要先阅读并同意用户协议");
    throw new Error("terms not accepted");
  }
  const { document } = await getRuntime().personal.exportObservation(
    observationId,
    attachments,
    acceptance,
  );
  downloadText(`petaccess-contribution-${observationId.slice(0, 8)}.json`, document);
  notify("已生成提交包（尚未送达维护者）");
}

export async function exportContribution(draftId: string): Promise<void> {
  const { document } = await getRuntime().personal.exportContribution(draftId);
  downloadText(`petaccess-contribution-${draftId.slice(0, 8)}.json`, document);
  state.drafts = await getRuntime().personal.listDrafts();
  notify("已导出贡献草稿（尚未送达维护者）");
}

export async function importPersonal(text: string): Promise<void> {
  await getRuntime().personal.importAll(text);
  applySnapshot(await getRuntime().personal.snapshot());
  notify("导入完成");
}

export async function clearPersonal(): Promise<void> {
  await getRuntime().personal.clearAll();
  applySnapshot(await getRuntime().personal.snapshot());
  state.pets = [];
  state.favorites = [];
  state.observations = [];
  state.drafts = [];
  state.history = [];
  state.activePetId = null;
  notify("已清除本设备个人数据");
}
