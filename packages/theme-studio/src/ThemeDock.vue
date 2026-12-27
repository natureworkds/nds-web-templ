<template>
  <div
    ref="dock"
    class="theme-dock"
    :class="{
      'theme-dock-expanded': panel !== null,
      'theme-dock-presets-open': panel === 'preset',
      'theme-dock-files-open': panel === 'files'
    }"
    :data-editor-open="editorOpen"
    :data-mode="editor.resolvedMode"
    :style="positionStyle"
    @pointerdown="start"
    @pointermove="move"
    @pointerup="end"
    @pointercancel="end"
  >
    <ThemePresetPanel v-if="panel === 'preset'" :selected="profile.presetId" @select="choosePreset" />
    <ThemeFilePanel
      v-if="panel === 'files'"
      :source="files.source.value"
      :pending="Boolean(files.pending.value)"
      :busy="files.busy.value"
      :feedback="files.feedback.value"
      @export="files.exportFile"
      @import="files.pickFile"
      @confirm="files.confirm"
      @decline="files.decline"
    />
    <input
      ref="fileInput"
      type="file"
      accept=".json,application/json"
      data-testid="studio-import"
      hidden
      @change="files.readFile"
    />
    <div class="dock-operations">
      <button
        ref="presetTrigger"
        type="button"
        class="dock-preset-trigger"
        aria-label="官方推荐主题"
        title="官方推荐主题"
        :aria-expanded="panel === 'preset'"
        :aria-controls="panel === 'preset' ? 'nds-recommended-themes' : undefined"
        data-testid="studio-preset-open"
        @click="setPanel(panel === 'preset' ? null : 'preset')"
      >
        <DockIcon asset-id="studio.dock-palette" :src="paletteIcon" />
        <span v-if="panel === 'preset'">{{ profile.presetId === 'tencent-cloud' ? '腾讯云' : '默认主题' }}</span>
      </button>
      <button
        type="button"
        class="dock-adjust"
        :aria-pressed="editorOpen"
        aria-label="主参数调节"
        title="主参数调节"
        data-testid="theme-studio-open"
        @click="openEditor"
      >
        <DockIcon asset-id="studio.dock-adjust" :src="adjustIcon" />
        <span v-if="panel === null">主参数调节</span>
      </button>
      <button type="button" title="页面配置" aria-label="页面配置" @click="openSettings">
        <DockIcon asset-id="studio.dock-setting" :src="settingIcon" />
      </button>
      <button
        ref="fileTrigger"
        class="dock-file-trigger"
        type="button"
        title="主题文件（导入/导出）"
        aria-label="主题文件（导入/导出）"
        data-testid="theme-file-open"
        :aria-expanded="panel === 'files'"
        :aria-controls="panel === 'files' ? 'nds-theme-files' : undefined"
        @click="setPanel(panel === 'files' ? null : 'files')"
      >
        <DockIcon asset-id="studio.dock-download" :src="downloadIcon" />
        <span v-if="panel === 'files'">主题文件</span>
      </button>
      <t-popconfirm content="恢复默认主题？打开预览后可保存或取消。" @confirm="choosePreset('tdesign-default')">
        <button type="button" aria-label="恢复默认主题" title="恢复默认主题"><DockIcon asset-id="studio.dock-recover" :src="recoverIcon" /></button>
      </t-popconfirm>
      <button class="dock-grip" type="button" aria-label="拖动工具条" title="拖动工具条">⠿</button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, nextTick, watch, onMounted, onUnmounted } from 'vue';
import { useStudio } from './studio/use-studio';
import type { AdminThemeProfile } from '@nds/theme-core';
import DockIcon from './studio/DockIcon.vue';
import paletteIcon from './studio/palette.svg';
import adjustIcon from './studio/adjust.svg';
import settingIcon from './studio/setting.svg';
import downloadIcon from './studio/download.svg';
import recoverIcon from './studio/recover.svg';
import ThemePresetPanel from './studio/ThemePresetPanel.vue';
import ThemeFilePanel from './studio/ThemeFilePanel.vue';
import { useThemeFiles } from './studio/use-theme-files';
import { THEME_STUDIO_WIDTH } from './studio/geometry';
const props = defineProps<{ editorOpen: boolean }>();
const emit = defineEmits<{ open: []; preview: []; settings: []; preset: [id: AdminThemeProfile['presetId']] }>();
const { profile, editor } = useStudio();
type DockPanel = 'preset' | 'files' | null;
const panel = ref<DockPanel>(null);
const presetTrigger = ref<HTMLButtonElement>();
const fileTrigger = ref<HTMLButtonElement>();
const files = useThemeFiles(openImportedEditor);
const fileInput = files.input;
async function setPanel(next: DockPanel) {
  if (next === panel.value) return;
  const bottom = dock.value?.getBoundingClientRect().bottom;
  if (panel.value === 'files') files.cancel();
  panel.value = next;
  await nextTick();
  if (pos.value && bottom !== undefined) pos.value = clamp(pos.value.x, bottom - (dock.value?.offsetHeight ?? 0));
}
function choosePreset(id: AdminThemeProfile['presetId']) {
  void setPanel(null);
  emit('preset', id);
}
function openImportedEditor() {
  void setPanel(null);
  emit('preview');
}
function openEditor() {
  void setPanel(null);
  emit('open');
}
function openSettings() {
  void setPanel(null);
  emit('settings');
}
function outside(e: PointerEvent) {
  if (panel.value && e.target instanceof Node && !dock.value?.contains(e.target)) void setPanel(null);
}
function escape(e: KeyboardEvent) {
  if (e.key !== 'Escape' || !panel.value) return;
  if (dock.value?.contains(document.activeElement))
    (panel.value === 'preset' ? presetTrigger : fileTrigger).value?.focus();
  void setPanel(null);
}
watch([() => editor.activeUserId, () => editor.activeShell], () => void setPanel(null), { flush: 'sync' });
watch(
  () => props.editorOpen,
  async () => {
    await nextTick();
    if (pos.value) pos.value = clamp(pos.value.x, pos.value.y);
  }
);
const dock = ref<HTMLElement>();
const pos = ref<{ x: number; y: number } | null>(null);
const positionStyle = computed(() => ({
  '--nds-theme-studio-width': THEME_STUDIO_WIDTH + 'px',
  ...(pos.value ? { left: pos.value.x + 'px', top: pos.value.y + 'px', bottom: 'auto', transform: 'none' } : {})
}));
let dragging: { id: number; dx: number; dy: number } | null = null;
function clamp(x: number, y: number) {
  return {
    x: Math.max(
      0,
      Math.min(x, window.innerWidth - (props.editorOpen ? THEME_STUDIO_WIDTH : 0) - (dock.value?.offsetWidth ?? 0))
    ),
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
  if (window.innerWidth <= 960) void setPanel(null);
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
.theme-dock > input[hidden] {
  display: none;
}
.theme-dock[data-editor-open='true'] {
  left: calc((100% - var(--nds-theme-studio-width)) / 2);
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
.theme-dock-presets-open .dock-preset-trigger,
.theme-dock-files-open .dock-file-trigger {
  width: 216px;
  gap: 8px;
  font:
    16px/24px system-ui,
    sans-serif;
}
.theme-dock-presets-open .dock-adjust,
.theme-dock-files-open .dock-adjust {
  width: 48px;
}
@media (max-width: 960px) {
  .theme-dock {
    display: none;
  }
}
</style>
