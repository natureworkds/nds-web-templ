<script setup lang="ts">
import { computed } from 'vue';
import { UiProvider } from 'virtual:ui-adapter';
import type { WatermarkProps } from 'virtual:ui-adapter';
import { useAppStore } from './stores/modules/app';
import { useThemeStore } from './stores/modules/theme';

defineOptions({
  name: 'App'
});

const appStore = useAppStore();
const themeStore = useThemeStore();

const watermarkProps = computed<WatermarkProps>(() => {
  return {
    content: themeStore.watermarkContent,
    cross: true,
    fullscreen: true,
    fontSize: 14,
    lineHeight: 14,
    width: 384,
    height: 384,
    xOffset: 12,
    yOffset: 60,
    rotate: -13,
    zIndex: 9999,
    fontColor: themeStore.darkMode ? 'rgba(200, 200, 200, 0.03)' : 'rgba(200, 200, 200, 0.2)'
  };
});
</script>

<template>
  <UiProvider
    :dark="themeStore.darkMode"
    :locale="appStore.locale"
    :colors="themeStore.themeColors"
    :settings="themeStore"
    :overrides="themeStore.libraryOverrides"
    class="h-full"
  >
    <AppProvider>
      <RouterView class="bg-layout" />
      <NWatermark v-if="themeStore.watermark.visible" v-bind="watermarkProps" />
    </AppProvider>
  </UiProvider>
</template>

<style scoped></style>
