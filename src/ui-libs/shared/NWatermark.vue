<script setup lang="ts">
import { computed } from 'vue';
import type { UiWatermarkProps } from '../types';
import { makeWatermarkSvg } from './watermark';
defineOptions({ name: 'UiWatermark' });
const props = defineProps<UiWatermarkProps>();
const background = computed(() => 'url("data:image/svg+xml,' + encodeURIComponent(makeWatermarkSvg(props)) + '")');
</script>
<template>
  <div
    :style="{
      position: fullscreen ? 'fixed' : 'relative',
      ...(fullscreen ? { inset: 0, pointerEvents: 'none' } : {}),
      zIndex: zIndex ?? 9999
    }"
  >
    <slot />
    <div
      aria-hidden="true"
      data-nds-watermark
      :style="{ position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: background }"
    />
  </div>
</template>
