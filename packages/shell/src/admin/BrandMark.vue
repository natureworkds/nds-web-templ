<template>
  <img
    class="brand-mark"
    :class="{ 'brand-mark-compact': compact }"
    :src="compact ? ctx.chrome.brand.compact : mode === 'dark' ? ctx.chrome.brand.dark : ctx.chrome.brand.light"
    :alt="decorative ? '' : ctx.chrome.brand.label"
    :width="compact ? 32 : 188"
    :height="compact ? 32 : 26"
    data-testid="admin-brand-mark"
    :data-brand-variant="compact ? 'compact' : 'wordmark'"
    :data-brand-mode="mode"
  />
</template>
<script setup lang="ts">
import { useAdminShell, type AdminThemeMode } from './context';
const ctx = useAdminShell();
defineProps<{ mode: AdminThemeMode; compact?: boolean; decorative?: boolean }>();
</script>
<style scoped>
/* Structural brand geometry is independent of editable typography. */
.brand-mark {
  display: block;
  flex: none;
  width: 164px;
  max-width: 100%;
  height: 24px;
  object-fit: contain;
}
.brand-mark-compact {
  width: 24px;
}
</style>
