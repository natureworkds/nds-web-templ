<template>
  <div
    ref="dock"
    class="theme-dock"
    :class="{ 'theme-dock-expanded': presetVisible }"
    :data-mode="layout.resolvedMode"
    :style="positionStyle"
    @pointerdown="start"
    @pointermove="move"
    @pointerup="end"
    @pointercancel="end"
  >
    <ThemePresetPanel v-if="presetVisible" :selected="profile.presetId" @select="choosePreset" />
    <div class="dock-operations">
      <button
        ref="presetTrigger"
        type="button"
        class="dock-preset-trigger"
        aria-label="官方推荐主题"
        title="官方推荐主题"
        :aria-expanded="presetVisible"
        :aria-controls="presetVisible ? 'nds-recommended-themes' : undefined"
        data-testid="studio-preset-open"
        @click="setPresetVisible(!presetVisible)"
      >
        <DockIcon :src="paletteIcon" />
        <span v-if="presetVisible">{{ profile.presetId === 'tencent-cloud' ? '腾讯云' : '默认主题' }}</span>
      </button>
      <button
        type="button"
        class="dock-adjust"
        aria-label="主参数调节"
        title="主参数调节"
        data-testid="theme-studio-open"
        @click="openEditor"
      >
        <DockIcon :src="adjustIcon" />
        <span v-if="!presetVisible">主参数调节</span>
      </button>
      <button type="button" title="页面配置" aria-label="页面配置" @click="openSettings">
        <DockIcon :src="settingIcon" />
      </button>
      <button
        type="button"
        title="下载主题 CSS"
        aria-label="下载主题 CSS"
        @click="download('theme.css', exportOfficialThemeCss(profile), 'text/css')"
      >
        <DockIcon :src="downloadIcon" />
      </button>
      <t-popconfirm content="恢复默认主题？打开预览后可保存或取消。" @confirm="choosePreset('tdesign-default')">
        <button type="button" aria-label="恢复默认主题" title="恢复默认主题"><DockIcon :src="recoverIcon" /></button>
      </t-popconfirm>
      <button class="dock-grip" type="button" aria-label="拖动工具条" title="拖动工具条">⠿</button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, nextTick, onMounted, onUnmounted } from 'vue';
import { useStudio } from './studio/use-studio';
import { exportOfficialThemeCss } from '../../theme/admin-compiler';
import { download } from './studio/download';
import type { AdminThemeProfile } from '../../theme/admin-profile';
import DockIcon from './studio/DockIcon.vue';
import paletteIcon from './studio/palette.svg';
import adjustIcon from './studio/adjust.svg';
import settingIcon from './studio/setting.svg';
import downloadIcon from './studio/download.svg';
import recoverIcon from './studio/recover.svg';
import ThemePresetPanel from './studio/ThemePresetPanel.vue';
const emit = defineEmits<{ open: []; preset: [id: AdminThemeProfile['presetId']] }>();
const { profile, layout } = useStudio();
const presetVisible = ref(false);
const presetTrigger = ref<HTMLButtonElement>();
async function setPresetVisible(visible: boolean) {
  if (visible === presetVisible.value) return;
  const bottom = dock.value?.getBoundingClientRect().bottom;
  presetVisible.value = visible;
  await nextTick();
  // When the dock has been dragged, keep the operation row anchored while
  // the upper region expands/closes, then constrain the complete dock.
  if (pos.value && bottom !== undefined) pos.value = clamp(pos.value.x, bottom - (dock.value?.offsetHeight ?? 0));
}
function choosePreset(id: AdminThemeProfile['presetId']) {
  void setPresetVisible(false);
  emit('preset', id);
}
function openEditor() {
  void setPresetVisible(false);
  emit('open');
}
function openSettings() {
  void setPresetVisible(false);
  layout.setSettingDrawerVisible(true);
}
function outside(e: PointerEvent) {
  if (presetVisible.value && e.target instanceof Node && !dock.value?.contains(e.target)) void setPresetVisible(false);
}
function escape(e: KeyboardEvent) {
  if (e.key !== 'Escape' || !presetVisible.value) return;
  if (dock.value?.contains(document.activeElement)) presetTrigger.value?.focus();
  void setPresetVisible(false);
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
  if (window.innerWidth <= 960) void setPresetVisible(false);
  if (pos.value) pos.value = clamp(pos.value.x, pos.value.y);
}
onMounted(() => {
  window.addEventListener('resize', resize);
  document.addEventListener('pointerdown', outside);
  document.addEventListener('keydown', escape);
});
onUnmounted(() => {
  window.removeEventListener('resize', resize);
  document.removeEventListener('pointerdown', outside);
  document.removeEventListener('keydown', escape);
});
</script>
<style scoped>
.theme-dock {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  padding: 8px;
  background: var(--td-bg-color-secondarycontainer);
  border-radius: 40px;
  z-index: 40;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
}
.dock-operations {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dock-operations button {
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
.theme-dock .dock-adjust {
  gap: 10px;
  width: 210px;
}
.theme-dock .dock-grip {
  cursor: grab;
  touch-action: none;
  min-width: 30px;
}
.theme-dock-expanded {
  --nds-dock-preset-text: rgba(0, 0, 0, 0.9);
  --nds-dock-preset-card: #fff;
  background: rgba(238, 238, 238, 0.6);
  backdrop-filter: blur(10px);
  border-radius: 32px;
  box-shadow: none;
}
.theme-dock-expanded[data-mode='dark'] {
  --nds-dock-preset-text: rgba(255, 255, 255, 0.9);
  --nds-dock-preset-card: #383838;
  background: rgba(44, 44, 44, 0.6);
}
.theme-dock-expanded .dock-preset-trigger {
  width: 216px;
  gap: 8px;
  font:
    16px/24px system-ui,
    sans-serif;
}
.theme-dock-expanded .dock-adjust {
  width: 48px;
}
@media (max-width: 960px) {
  .theme-dock {
    display: none;
  }
}
</style>
