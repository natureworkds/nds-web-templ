<template>
  <div class="nds-card border-[var(--td-warning-color)] flex flex-col gap-2" data-testid="confirm-card">
    <div class="flex items-center justify-between">
      <span class="text-sm font-semibold text-[var(--td-warning-color)]">高危动作人工确认 (R06)</span>
      <t-tag size="small" theme="warning" variant="light">{{ ticket.action }}</t-tag>
    </div>
    <div class="text-xs text-[var(--td-text-color-secondary)]">
      <div>CallId (幂等键): {{ ticket.callId }}</div>
      <div>ParamsHash: {{ ticket.paramsHash }}</div>
      <div>参数预览: {{ ticket.inputPreview }}</div>
    </div>
    <div class="flex gap-2">
      <t-button size="small" theme="danger" data-testid="confirm-card-approve" @click="$emit('approve', ticket)">
        确认执行
      </t-button>
      <t-button size="small" variant="outline" data-testid="confirm-card-reject" @click="$emit('reject', ticket)">
        拒绝
      </t-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ConfirmationTicket } from '@nds/platform-runtime';

defineProps<{
  ticket: ConfirmationTicket;
}>();

defineEmits<{
  approve: [ticket: ConfirmationTicket];
  reject: [ticket: ConfirmationTicket];
}>();
</script>
