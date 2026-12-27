<template>
  <img :src="resolved" :alt="alt ?? ''" @error="useLocal" />
</template>
<script setup lang="ts">
import { useThemeAssetUrl } from '@nds/theme-runtime/assets-vue';
const props = defineProps<{ assetId: string; src: string; alt?: string }>();
const { src: resolved, useLocal } = useThemeAssetUrl(() => props.assetId, () => props.src);
</script>
