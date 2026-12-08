<script setup lang="ts">
/** 宠物：本地档案，存在的意义是让场所判断有个体语境。 */
import { ref } from "vue";
import { deletePet, randomId, savePet, setActivePet, state } from "../store";
import type { PetProfile } from "@petaccess/storage-adapters";
import { friendlinessLabel, handlingLabel, serviceRoleLabel, speciesLabel } from "../labels";
import PetForm from "../components/PetForm.vue";

const editing = ref<PetProfile | null>(null);

function blank(): PetProfile {
  const now = new Date().toISOString();
  return {
    id: randomId(),
    name: "",
    species: "dog",
    breed: null,
    weight_kg: null,
    shoulder_height_cm: null,
    service_role: "none",
    birthday: null,
    neutered: null,
    handling: null,
    friendly_with_children: "unknown",
    friendly_with_dogs: "unknown",
    vaccination_valid_until: null,
    vaccination_note: null,
    gear: [],
    confirmed_by_user: true,
    notes: null,
    created_at: now,
    updated_at: now,
  };
}

function startNew(): void {
  editing.value = blank();
}
function startEdit(pet: PetProfile): void {
  editing.value = { ...pet };
}
async function submit(pet: PetProfile): Promise<void> {
  const payload = { ...pet, updated_at: new Date().toISOString() };
  await savePet(payload);
  editing.value = null;
}
</script>

<template>
  <section class="pa-page">
    <header class="pa-page-head">
      <h1>宠物</h1>
      <p class="pa-lede">
        档案只保存在这台设备上。选中某一只后，场所页会按它的物种、体重、肩高与身份给出个体判断。
      </p>
    </header>

    <div class="pa-actions">
      <button type="button" class="pa-primary" @click="startNew">新建档案</button>
    </div>

    <p v-if="!state.pets.length" class="pa-empty">
      还没有本地宠物档案。你也可以不建档案，直接浏览公共事实。
    </p>

    <ul class="pa-list">
      <li v-for="pet in state.pets" :key="pet.id">
        <div class="pa-item">
          <p class="pa-item-head">
            <span class="pa-badge">{{ speciesLabel(pet.species) }}</span>
            {{ pet.name }}
            <span v-if="state.activePetId === pet.id" class="pa-badge pa-badge-active"
              >当前出行</span
            >
          </p>
          <p class="pa-meta">
            {{ pet.breed ?? "品种未填" }} · {{ pet.weight_kg ?? "?" }}kg · 肩高
            {{ pet.shoulder_height_cm ?? "?" }}cm · {{ serviceRoleLabel(pet.service_role) }}
          </p>
          <p class="pa-meta">
            {{ pet.birthday ? `生日 ${pet.birthday}` : "生日未填" }} ·
            {{ pet.neutered === null ? "绝育未填" : pet.neutered ? "已绝育" : "未绝育" }} ·
            {{ handlingLabel(pet.handling) }}
          </p>
          <p class="pa-meta">
            对儿童 {{ friendlinessLabel(pet.friendly_with_children) }} · 对其他犬
            {{ friendlinessLabel(pet.friendly_with_dogs) }} ·
            {{
              pet.vaccination_valid_until
                ? `疫苗有效至 ${pet.vaccination_valid_until}`
                : "疫苗日期未填"
            }}
          </p>
          <p v-if="(pet.gear ?? []).length" class="pa-meta">装备：{{ pet.gear.join("、") }}</p>
          <div class="pa-row-actions">
            <button type="button" class="pa-link" @click="setActivePet(pet.id)">设为当前</button>
            <button type="button" class="pa-link" @click="startEdit(pet)">编辑</button>
            <button type="button" class="pa-link" @click="deletePet(pet.id)">删除</button>
          </div>
        </div>
      </li>
    </ul>

    <PetForm
      v-if="editing"
      :pet="editing"
      :editing-existing="state.pets.some((pet) => pet.id === editing?.id)"
      @save="submit"
      @cancel="editing = null"
    />

    <p class="pa-fine">
      服务犬与普通宠物在规则适用范围上不是一回事：服役犬规则只约束服役犬查询，
      普通宠物规则也不自动适用于服役犬。
    </p>
  </section>
</template>

<style scoped src="./StaticPetsView.css"></style>
