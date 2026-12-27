<template>
  <section class="dock-preset-panel" id="nds-recommended-themes" aria-labelledby="nds-recommended-title">
    <h4 id="nds-recommended-title" class="dock-preset-title">官方推荐</h4>
    <div class="dock-presets">
      <button
        v-for="item in presets"
        :key="item.id"
        type="button"
        class="dock-preset-card"
        :aria-pressed="selected === item.id"
        :data-testid="'studio-preset-' + item.id"
        @click="emit('select', item.id)"
      >
        <span class="preset-swatch" :style="{ backgroundColor: item.color }">
          <AssetImage class="preset-logo" :asset-id="'studio.preset-' + item.id" :src="item.icon" alt="" />
          <AssetImage v-if="selected === item.id" class="preset-selected" asset-id="studio.preset-selected" :src="selectedIcon" alt="" />
        </span>
        <span class="preset-label">{{ item.label }}</span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import AssetImage from './AssetImage.vue';
import type { AdminThemeProfile } from '@nds/theme-core';
import defaultIcon from './tdesign-original.svg';
import tcloudIcon from './tencent-cloud.svg';
import selectedIcon from './preset-selected.svg';

type PresetId = AdminThemeProfile['presetId'];
defineProps<{ selected: PresetId }>();
const emit = defineEmits<{ select: [id: PresetId] }>();
const presets = [
  { id: 'tdesign-default', label: '默认主题', color: '#0052D9', icon: defaultIcon },
  { id: 'tencent-cloud', label: '腾讯云', color: '#006EFF', icon: tcloudIcon }
] as const;
</script>

<style scoped>
/* Official Web generator 1.3.0: the recommendation region belongs to the
   floating dock, not a business-theme popup. Keep its controls legible even
   when a custom Admin font/size/radius token is extreme. */
.dock-preset-panel {
  box-sizing: border-box;
  flex: none;
  height: 148px;
  padding-top: 8px;
  color: var(--nds-dock-preset-text);
  font:
    14px/22px system-ui,
    sans-serif;
}
.dock-preset-title {
  font: inherit;
  font-weight: 600;
  letter-spacing: normal;
  margin: 0 0 8px 12px;
}
.dock-presets {
  display: flex;
  gap: 8px;
}
.dock-preset-card {
  box-sizing: border-box;
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 90px;
  height: 96px;
  padding: 6px 6px 0;
  border: 0;
  border-radius: 18px;
  background: var(--nds-dock-preset-card);
  color: inherit;
  font:
    12px/20px system-ui,
    sans-serif;
  cursor: pointer;
  transition: transform 0.2s cubic-bezier(0.38, 0, 0.24, 1);
}
.dock-preset-card:hover {
  transform: scale(1.05);
}
.dock-preset-card:focus-visible {
  outline: 2px solid #4789ff;
  outline-offset: -2px;
}
.preset-swatch {
  box-sizing: border-box;
  display: block;
  flex: none;
  width: 78px;
  height: 62px;
  padding: 8px 6px;
  border-radius: 12px;
  position: relative;
  overflow: hidden;
}
.preset-logo {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
}
.preset-selected {
  position: absolute;
  top: 30px;
  right: 0;
  width: 36px;
  height: 36px;
}
.preset-label {
  display: block;
  width: 100%;
  margin: 4px 0;
  text-align: center;
  font: inherit;
}
@media (prefers-reduced-motion: reduce) {
  .dock-preset-card {
    transition: none;
  }
}
</style>
