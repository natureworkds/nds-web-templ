<template>
  <img
    class="brand-mark"
    :class="{ 'brand-mark-compact': compact }"
    :src="src"
    @error="useLocal"
    :alt="decorative ? '' : ctx.chrome.brand.label"
    :width="compact ? 32 : 188"
    :height="compact ? 32 : 26"
    data-testid="admin-brand-mark"
    :data-brand-variant="compact ? 'compact' : 'wordmark'"
    :data-brand-mode="mode"
  />
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { useAdminShell, type AdminThemeMode } from './context';
import { useAdminImageAsset } from './image-asset';
const ctx = useAdminShell();
const props = defineProps<{ mode: AdminThemeMode; compact?: boolean; decorative?: boolean }>();
const variant = computed(() => props.compact ? 'compact' : props.mode);
const { src, useLocal } = useAdminImageAsset(
  () => 'logo.' + variant.value,
  () => ctx.chrome.brand[variant.value]
);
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
