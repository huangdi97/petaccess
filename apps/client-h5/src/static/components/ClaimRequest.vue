<script setup lang="ts">
/**
 * 认领申请：管理方证明身份后，才能发布"管理方说明"。
 * 这里只生成一个包，能否认领由维护者决定。
 */
import { ref } from "vue";
import { buildClaimPackage } from "../claim";

const props = defineProps<{ placeId: string }>();
const claimant = ref("");
const role = ref("管理方");
const proof = ref("");
const message = ref<string | null>(null);

function download(): void {
  try {
    const document = buildClaimPackage({
      placeId: props.placeId,
      claimant: claimant.value,
      role: role.value,
      proof: proof.value,
    });
    const url = URL.createObjectURL(new Blob([document], { type: "application/json" }));
    const link = window.document.createElement("a");
    link.href = url;
    link.download = `petaccess-claim-${props.placeId.slice(0, 8)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    message.value = "已生成认领申请，请交给维护者核验身份";
  } catch (error) {
    message.value = error instanceof Error ? error.message : String(error);
  }
}
</script>

<template>
  <details class="pa-more pa-claim">
    <summary>我是管理方，申请认领</summary>
    <form class="pa-claim-form" @submit.prevent="download">
      <input v-model="claimant" type="text" placeholder="你的称呼 / 单位" />
      <input v-model="role" type="text" placeholder="身份，例如：管理方 / 店长" />
      <textarea
        v-model="proof"
        rows="3"
        placeholder="证明方式：可核验的页面、联系方式或可回拨的电话（至少 20 个字）"
      ></textarea>
      <button type="submit" class="pa-secondary">生成认领申请</button>
      <p v-if="message" class="pa-scope">{{ message }}</p>
    </form>
  </details>
</template>
