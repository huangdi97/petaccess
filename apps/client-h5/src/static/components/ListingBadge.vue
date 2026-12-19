<script setup lang="ts">
import type { ResultStatus } from "@petaccess/domain-core";
import { statuses } from "../listing";
import PaIcon from "../../components/ui/PaIcon.vue";
defineProps<{ status: ResultStatus; area?: string }>();
</script>
<template>
  <span class="status-tag" :class="statuses[status].tone"
    ><PaIcon :name="statuses[status].icon" :size="15" />{{ area }}
    {{ statuses[status].label }}</span
  >
</template>
<style scoped>
.status-tag {
  font-size: 13px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  width: fit-content;
  border-radius: 8px;
  padding: 4px 8px;
  font-weight: 600;
  line-height: 1.4;
}
.pa-icon {
  flex-shrink: 0;
}
.allowed {
  color: var(--pa-color-status-allowed);
  background: var(--pa-color-status-allowed-bg);
}
.conditional {
  color: var(--pa-color-status-conditional);
  background: var(--pa-color-status-conditional-bg);
}
.restricted {
  color: var(--pa-color-status-restricted);
  background: var(--pa-color-status-restricted-bg);
}
.unknown {
  color: var(--pa-color-status-unknown);
  background: var(--pa-color-status-unknown-bg);
}
.conflict {
  color: var(--pa-color-status-conflict);
  background: var(--pa-color-status-conflict-bg);
}
</style>
