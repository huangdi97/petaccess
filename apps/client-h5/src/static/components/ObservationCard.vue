<script setup lang="ts">
/**
 * One device-local observation. The card owns its own export actions so the page
 * stays inside the engineering gate's vue budget, and so "what leaves the device"
 * is decided next to the record rather than three hundred lines away.
 */
import { ref } from "vue";
import { notify } from "../store";
import { exportObservationPackage } from "../store-personal";
import { formatTimestamp } from "../labels";
import { describeAttachment, type AttachmentMeta } from "../submission";

const props = defineProps<{
  item: {
    id: string;
    fact_type: string;
    observed_at: string;
    note: string | null;
    place_id: string;
  };
  placeName: string | null;
}>();

const emit = defineEmits<{ delete: [id: string] }>();

const photoInput = ref<HTMLInputElement | null>(null);
const pending = ref<string | null>(null);

async function exportText(): Promise<void> {
  await exportObservationPackage(props.item.id);
}

function askForPhotos(): void {
  pending.value = props.item.id;
  photoInput.value?.click();
}

async function onPhotos(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const id = pending.value;
  pending.value = null;
  if (!id || !input.files?.length) return;
  const attachments: AttachmentMeta[] = [];
  for (const file of Array.from(input.files)) attachments.push(await describeAttachment(file));
  await exportObservationPackage(id, attachments);
  input.value = "";
  notify(`${attachments.length} 张图片已登记到提交包，请连同图片文件一起交给维护者`);
}
</script>

<template>
  <div class="pa-item">
    <p class="pa-item-head">
      <span class="pa-badge">仅本设备</span>
      {{ item.fact_type }} · {{ formatTimestamp(item.observed_at) }}
    </p>
    <p v-if="item.note" class="pa-meta">{{ item.note }}</p>
    <p class="pa-meta">{{ placeName ?? "该场所未包含在当前数据包中" }}</p>
    <div class="pa-actions">
      <button type="button" class="pa-link" @click="exportText">生成提交包</button>
      <button type="button" class="pa-link" @click="askForPhotos">附带图片证据</button>
      <button type="button" class="pa-link" @click="emit('delete', item.id)">删除</button>
    </div>
    <input ref="photoInput" type="file" accept="image/*" multiple hidden @change="onPhotos" />
  </div>
</template>

<style scoped src="./ObservationCard.css"></style>
