<script setup lang="ts">
/** 宠物：本地档案，存在的意义是让场所判断有个体语境。 */
import { ref } from "vue";
import { deletePet, randomId, savePet, setActivePet, state } from "../store";
import type { PetProfile } from "@petaccess/storage-adapters";
import { serviceRoleLabel, speciesLabel } from "../labels";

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
async function submit(): Promise<void> {
  if (!editing.value || !editing.value.name.trim()) return;
  const payload = { ...editing.value, updated_at: new Date().toISOString() };
  await savePet(payload);
  editing.value = null;
}
function numberOrNull(value: string): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) && value !== "" ? parsed : null;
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
          <div class="pa-row-actions">
            <button type="button" class="pa-link" @click="setActivePet(pet.id)">设为当前</button>
            <button type="button" class="pa-link" @click="startEdit(pet)">编辑</button>
            <button type="button" class="pa-link" @click="deletePet(pet.id)">删除</button>
          </div>
        </div>
      </li>
    </ul>

    <form v-if="editing" class="pa-form" @submit.prevent="submit">
      <h2>{{ state.pets.some((pet) => pet.id === editing?.id) ? "编辑档案" : "新建档案" }}</h2>
      <label class="pa-field"
        ><span>名称</span><input v-model="editing.name" type="text" required
      /></label>
      <label class="pa-field"
        ><span>物种</span>
        <select v-model="editing.species">
          <option value="dog">犬</option>
          <option value="cat">猫</option>
          <option value="other">其他</option>
        </select>
      </label>
      <label class="pa-field"
        ><span>品种</span>
        <input
          :value="editing.breed ?? ''"
          type="text"
          @input="editing.breed = ($event.target as HTMLInputElement).value || null"
        />
      </label>
      <label class="pa-field"
        ><span>体重 kg</span>
        <input
          :value="editing.weight_kg ?? ''"
          type="number"
          step="0.1"
          min="0"
          @input="editing.weight_kg = numberOrNull(($event.target as HTMLInputElement).value)"
        />
      </label>
      <label class="pa-field"
        ><span>肩高 cm</span>
        <input
          :value="editing.shoulder_height_cm ?? ''"
          type="number"
          step="1"
          min="0"
          @input="
            editing.shoulder_height_cm = numberOrNull(($event.target as HTMLInputElement).value)
          "
        />
      </label>
      <label class="pa-field"
        ><span>身份</span>
        <select v-model="editing.service_role">
          <option value="none">普通宠物</option>
          <option value="in_training">服役犬（训练中）</option>
          <option value="working">服役犬（工作中）</option>
          <option value="unknown">不确定</option>
        </select>
      </label>
      <label class="pa-field"
        ><span>备注</span>
        <input
          :value="editing.notes ?? ''"
          type="text"
          @input="editing.notes = ($event.target as HTMLInputElement).value || null"
        />
      </label>
      <label class="pa-check">
        <input v-model="editing.confirmed_by_user" type="checkbox" /> 我已确认以上信息由我本人填写
      </label>
      <div class="pa-actions">
        <button type="submit" class="pa-primary">保存</button>
        <button type="button" class="pa-secondary" @click="editing = null">取消</button>
      </div>
    </form>

    <p class="pa-fine">
      服务犬与普通宠物在规则适用范围上不是一回事：服役犬规则只约束服役犬查询，
      普通宠物规则也不自动适用于服役犬。
    </p>
  </section>
</template>

<style scoped src="./StaticPetsView.css"></style>
