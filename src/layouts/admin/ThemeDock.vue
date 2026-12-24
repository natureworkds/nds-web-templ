<template>
  <div
    ref="dock"
    class="theme-dock"
    :style="positionStyle"
    @pointerdown="start"
    @pointermove="move"
    @pointerup="end"
    @pointercancel="end"
  >
    <t-popup v-model:visible="presetVisible" trigger="click" placement="top" :destroy-on-close="true">
      <button type="button" aria-label="官方推荐主题" title="官方推荐主题" data-testid="studio-preset-open">
        <img :src="paletteIcon" alt="" />
      </button>
      <template #content>
        <div>
          <h4>官方推荐</h4>
          <div class="dock-presets">
            <button
              v-for="item in presets"
              :key="item.id"
              type="button"
              :data-testid="'studio-preset-' + item.id"
              @click="choosePreset(item.id)"
            >
              <div class="preset-swatch" :style="{ background: item.color }">
                <img :src="item.icon" :alt="item.subtitle" />
                <span v-if="profile.presetId === item.id" aria-label="已选择">✓</span>
              </div>
              <small>{{ item.label }}</small>
            </button>
          </div>
        </div>
      </template>
    </t-popup>
    <button type="button" class="dock-adjust" data-testid="theme-studio-open" @click="emit('open')">
      <img :src="adjustIcon" alt="" />
      主参数调节
    </button>
    <button type="button" title="页面配置" aria-label="页面配置" @click="layout.setSettingDrawerVisible(true)">
      <img :src="settingIcon" alt="" />
    </button>
    <button
      type="button"
      title="下载主题 CSS"
      aria-label="下载主题 CSS"
      @click="download('theme.css', exportOfficialThemeCss(profile), 'text/css')"
    >
      <img :src="downloadIcon" alt="" />
    </button>
    <t-popconfirm content="恢复默认主题？打开预览后可保存或取消。" @confirm="emit('preset', 'tdesign-default')">
      <button type="button" aria-label="恢复默认主题" title="恢复默认主题"><img :src="recoverIcon" alt="" /></button>
    </t-popconfirm>
    <button class="dock-grip" type="button" aria-label="拖动工具条" title="拖动工具条">⠿</button>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue';
import { useStudio } from './studio/use-studio';
import { exportOfficialThemeCss } from '../../theme/admin-compiler';
import { download } from './studio/download';
import type { AdminThemeProfile } from '../../theme/admin-profile';
import paletteIcon from './studio/palette.svg';
import adjustIcon from './studio/adjust.svg';
import settingIcon from './studio/setting.svg';
import downloadIcon from './studio/download.svg';
import recoverIcon from './studio/recover.svg';
import defaultIcon from './studio/tdesign-original.svg';
import tcloudIcon from './studio/tencent-cloud.svg';
const emit = defineEmits<{ open: []; preset: [id: AdminThemeProfile['presetId']] }>();
const { profile, layout } = useStudio();
const presets = [
  { id: 'tdesign-default', label: '默认主题', subtitle: 'TDesign Original', color: '#0052D9', icon: defaultIcon },
  { id: 'tencent-cloud', label: '腾讯云', subtitle: 'Tencent Cloud', color: '#006EFF', icon: tcloudIcon }
] as const;
const presetVisible = ref(false);
function choosePreset(id: AdminThemeProfile['presetId']) {
  presetVisible.value = false;
  emit('preset', id);
}
const dock = ref<HTMLElement>();
const pos = ref<{ x: number; y: number } | null>(null);
const positionStyle = computed(() =>
  pos.value ? { left: pos.value.x + 'px', top: pos.value.y + 'px', bottom: 'auto', transform: 'none' } : {}
);
let dragging: { id: number; dx: number; dy: number } | null = null;
function clamp(x: number, y: number) {
  return {
    x: Math.max(0, Math.min(x, window.innerWidth - (dock.value?.offsetWidth ?? 0))),
    y: Math.max(0, Math.min(y, window.innerHeight - (dock.value?.offsetHeight ?? 0)))
  };
}
function start(e: PointerEvent) {
  if (!(e.target as HTMLElement).closest('.dock-grip') || !dock.value) return;
  const rect = dock.value.getBoundingClientRect();
  dragging = { id: e.pointerId, dx: e.clientX - rect.x, dy: e.clientY - rect.y };
  dock.value.setPointerCapture(e.pointerId);
}
function move(e: PointerEvent) {
  if (dragging?.id === e.pointerId) pos.value = clamp(e.clientX - dragging.dx, e.clientY - dragging.dy);
}
function end() {
  dragging = null;
}
function resize() {
  if (pos.value) pos.value = clamp(pos.value.x, pos.value.y);
}
onMounted(() => window.addEventListener('resize', resize));
onUnmounted(() => window.removeEventListener('resize', resize));
</script>
<style scoped>
.theme-dock {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  background: var(--td-bg-color-secondarycontainer);
  border-radius: 40px;
  z-index: 40;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
}
.theme-dock button {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 28px;
  border: 1px solid var(--td-component-stroke);
  background: var(--td-bg-color-container);
  color: var(--td-text-color-secondary);
  height: 48px;
  min-width: 48px;
  cursor: pointer;
}
.theme-dock button img {
  width: 24px;
  height: 24px;
}
.theme-dock .dock-adjust {
  gap: 10px;
  width: 210px;
}
.theme-dock .dock-grip {
  cursor: grab;
  touch-action: none;
  min-width: 30px;
}
.dock-presets {
  display: flex;
  gap: 10px;
}
.dock-presets button {
  border: 0;
  border-radius: 8px;
  padding: 12px;
  text-align: left;
  min-width: 84px;
  height: auto;
  flex-direction: column;
  background: var(--td-bg-color-container);
  cursor: pointer;
}
.preset-swatch {
  width: 78px;
  height: 62px;
  border-radius: 9px;
  padding: 8px;
  position: relative;
}
.preset-swatch img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.preset-swatch span {
  position: absolute;
  bottom: 2px;
  right: 4px;
  color: white;
}
.dock-presets small {
  display: block;
  opacity: 0.8;
}
@media (max-width: 960px) {
  .theme-dock {
    display: none;
  }
}
</style>
