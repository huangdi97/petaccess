<script setup lang="ts">
/**
 * Consent before submission. Reading the terms is not a link in a footer: the
 * acceptance carries the version and the timestamp, and the package records it.
 */
import { TERMS_VERSION, acceptTerms } from "../terms";

defineProps<{ accepted: boolean }>();
const emit = defineEmits<{ accept: [] }>();

function agree(): void {
  acceptTerms();
  emit("accept");
}
</script>

<template>
  <label class="pa-check">
    <input type="checkbox" :checked="accepted" @change="agree" />
    我已阅读并同意<a href="#/terms" target="_blank" rel="noopener">《用户协议》</a>({{
      TERMS_VERSION
    }})：内容为亲眼所见、我有权提交、不含他人可识别信息。
  </label>
</template>
