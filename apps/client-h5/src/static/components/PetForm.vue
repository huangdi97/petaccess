<script setup lang="ts">
/** The pet form is its own component: the view was over the size the gate allows. */
import { computed, ref } from "vue";
import type { PetProfile } from "@petaccess/storage-adapters";

const props = defineProps<{ pet: PetProfile; editingExisting: boolean }>();
const emit = defineEmits<{ save: [pet: PetProfile]; cancel: [] }>();

/** A working copy: a form may edit, but it must not write through a prop. */
const draft = ref<PetProfile>({ ...props.pet });

/** Gear is typed as one line, stored as a list: "牵引绳、水碗". */
const gearText = computed({
  get: () => (draft.value.gear ?? []).join("、"),
  set: (value: string) => {
    draft.value.gear = value
      .split(/[、,，\s]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  },
});

function numberOrNull(value: string): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) && value !== "" ? parsed : null;
}
</script>

<template>
  <form class="pa-form" @submit.prevent="emit('save', draft)">
    <h2>{{ editingExisting ? "编辑档案" : "新建档案" }}</h2>
    <label class="pa-field"
      ><span>名称</span><input v-model="draft.name" type="text" required
    /></label>
    <label class="pa-field"
      ><span>物种</span>
      <select v-model="draft.species">
        <option value="dog">犬</option>
        <option value="cat">猫</option>
        <option value="other">其他</option>
      </select>
    </label>
    <label class="pa-field"
      ><span>品种</span>
      <input
        :value="draft.breed ?? ''"
        type="text"
        @input="draft.breed = ($event.target as HTMLInputElement).value || null"
      />
    </label>
    <label class="pa-field"
      ><span>体重 kg</span>
      <input
        :value="draft.weight_kg ?? ''"
        type="number"
        step="0.1"
        min="0"
        @input="draft.weight_kg = numberOrNull(($event.target as HTMLInputElement).value)"
      />
    </label>
    <label class="pa-field"
      ><span>肩高 cm</span>
      <input
        :value="draft.shoulder_height_cm ?? ''"
        type="number"
        step="1"
        min="0"
        @input="draft.shoulder_height_cm = numberOrNull(($event.target as HTMLInputElement).value)"
      />
    </label>
    <label class="pa-field"
      ><span>身份</span>
      <select v-model="draft.service_role">
        <option value="none">普通宠物</option>
        <option value="in_training">服役犬（训练中）</option>
        <option value="working">服役犬（工作中）</option>
        <option value="unknown">不确定</option>
      </select>
    </label>
    <label class="pa-field"
      ><span>生日</span>
      <input
        :value="draft.birthday ?? ''"
        type="date"
        @input="draft.birthday = ($event.target as HTMLInputElement).value || null"
      />
    </label>
    <label class="pa-field"
      ><span>是否绝育</span>
      <select v-model="draft.neutered">
        <option :value="null">未填</option>
        <option :value="true">已绝育</option>
        <option :value="false">未绝育</option>
      </select>
    </label>
    <label class="pa-field"
      ><span>外出方式</span>
      <select v-model="draft.handling">
        <option :value="null">未填</option>
        <option value="leash">牵引绳</option>
        <option value="harness">胸背带</option>
        <option value="carrier">背包或推车</option>
        <option value="free">无约束</option>
      </select>
    </label>
    <label class="pa-field"
      ><span>对儿童</span>
      <select v-model="draft.friendly_with_children">
        <option value="unknown">未填</option>
        <option value="friendly">友好</option>
        <option value="cautious">需谨慎</option>
      </select>
    </label>
    <label class="pa-field"
      ><span>对其他犬</span>
      <select v-model="draft.friendly_with_dogs">
        <option value="unknown">未填</option>
        <option value="friendly">友好</option>
        <option value="cautious">需谨慎</option>
      </select>
    </label>
    <label class="pa-field"
      ><span>疫苗有效至</span>
      <input
        :value="draft.vaccination_valid_until ?? ''"
        type="date"
        @input="draft.vaccination_valid_until = ($event.target as HTMLInputElement).value || null"
      />
    </label>
    <label class="pa-field"
      ><span>疫苗说明</span>
      <input
        :value="draft.vaccination_note ?? ''"
        type="text"
        placeholder="例如：狂犬 2026-05，八联 2026-03"
        @input="draft.vaccination_note = ($event.target as HTMLInputElement).value || null"
      />
    </label>
    <label class="pa-field"
      ><span>常用装备</span>
      <input v-model="gearText" type="text" placeholder="用顿号分隔，例如：牵引绳、水碗、拾便袋" />
    </label>
    <label class="pa-field"
      ><span>备注</span>
      <input
        :value="draft.notes ?? ''"
        type="text"
        @input="draft.notes = ($event.target as HTMLInputElement).value || null"
      />
    </label>
    <label class="pa-check">
      <input v-model="draft.confirmed_by_user" type="checkbox" /> 我已确认以上信息由我本人填写
    </label>
    <div class="pa-actions">
      <button type="submit" class="pa-primary">保存</button>
      <button type="button" class="pa-secondary" @click="emit('cancel')">取消</button>
    </div>
  </form>
</template>
