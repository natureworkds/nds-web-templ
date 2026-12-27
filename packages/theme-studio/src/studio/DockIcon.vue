<template>
  <span class="dock-icon" aria-hidden="true" :style="{ '--nds-dock-icon-mask': 'url(' + JSON.stringify(resolved) + ')' }" />
</template>
<script setup lang="ts">
import { useThemeAssetUrl } from '@nds/theme-runtime/assets-vue';
const props = defineProps<{ assetId: string; src: string }>();
const { src: resolved } = useThemeAssetUrl(() => props.assetId, () => props.src);
</script>
<style scoped>
/* SVG as an external image cannot inherit button color. Reuse its official silhouette. */
.dock-icon {
  display: block;
  flex: none;
  width: 24px;
  height: 24px;
  background-color: currentColor;
  -webkit-mask: var(--nds-dock-icon-mask) center / contain no-repeat;
  mask: var(--nds-dock-icon-mask) center / contain no-repeat;
}
</style>
