<template>
  <img
    class="brand-mark"
    :class="{ 'brand-mark-compact': compact }"
    :src="compact ? logoIcon : mode === 'dark' ? logoDark : logoLight"
    :alt="decorative ? '' : 'TDesign Starter'"
    :width="compact ? 32 : 188"
    :height="compact ? 32 : 26"
    data-testid="admin-brand-mark"
    :data-brand-variant="compact ? 'compact' : 'wordmark'"
    :data-brand-mode="mode"
  />
</template>
<script setup lang="ts">
import logoDark from '../../assets/imgs/starter-logo-dark.svg';
import logoLight from '../../assets/imgs/starter-logo-light.svg';
import logoIcon from '../../assets/imgs/starter-t-logo.svg';
import type { ResolvedThemeMode } from '../../config/style';
defineProps<{ mode: ResolvedThemeMode; compact?: boolean; decorative?: boolean }>();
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
