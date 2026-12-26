<template>
  <section
    class="theme-file-panel"
    id="nds-theme-files"
    aria-labelledby="nds-theme-files-title"
    data-testid="theme-file-panel"
  >
    <header class="theme-file-title">
      <h4 id="nds-theme-files-title">主题文件</h4>
      <span class="theme-file-source" data-testid="theme-file-source">{{ source }}</span>
    </header>
    <p class="theme-file-group-title">导出</p>
    <div class="theme-file-exports">
      <button
        v-for="item in exports"
        :key="item.kind"
        type="button"
        class="theme-file-card"
        :data-testid="item.testId"
        @click="emit('export', item.kind)"
      >
        <strong>{{ item.label }}</strong>
        <small>{{ item.description }}</small>
      </button>
    </div>
    <p class="theme-file-group-title">导入</p>
    <button
      type="button"
      class="theme-file-card theme-file-import"
      data-testid="studio-import-trigger"
      :disabled="busy || pending"
      @click="emit('import')"
    >
      <strong>{{ busy ? '正在读取 JSON…' : '导入 JSON' }}</strong>
      <small>载入为草稿，保存后生效</small>
    </button>
    <div v-if="pending" class="theme-file-confirm" data-testid="theme-import-confirm">
      <p>当前有未保存的修改，是否用导入配置替换草稿？可通过撤销恢复。</p>
      <div class="theme-file-confirm-actions">
        <button type="button" data-testid="theme-import-cancel" @click="emit('decline')">取消导入</button>
        <button type="button" class="theme-file-primary" data-testid="theme-import-replace" @click="emit('confirm')">
          替换草稿
        </button>
      </div>
    </div>
    <p v-if="feedback" class="theme-file-feedback" role="status">{{ feedback }}</p>
  </section>
</template>

<script setup lang="ts">
import type { ThemeFileKind } from '../../../theme/admin-theme-files';
defineProps<{ source: string; pending: boolean; busy: boolean; feedback: string }>();
const emit = defineEmits<{ export: [kind: ThemeFileKind]; import: []; confirm: []; decline: [] }>();
const exports = [
  { kind: 'official-css', testId: 'studio-export-official-css', label: '官方 CSS', description: '通用 TDesign 样式' },
  { kind: 'nds-css', testId: 'studio-export-css', label: 'NDS CSS', description: '中后台专用样式' },
  { kind: 'json', testId: 'studio-export-json', label: '主题 JSON', description: '完整配置与迁移' }
] as const;
</script>

<style scoped>
.theme-file-panel {
  box-sizing: border-box;
  flex: none;
  inline-size: 100%;
  contain: inline-size;
  max-height: min(360px, calc(100dvh - 88px));
  overflow: auto;
  padding: 8px 4px 12px;
  color: var(--nds-dock-preset-text);
  font:
    14px/22px system-ui,
    sans-serif;
}
.theme-file-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8px;
}
.theme-file-title h4 {
  font: inherit;
  letter-spacing: normal;
  font-weight: 600;
  margin: 0;
}
.theme-file-source {
  border-radius: 12px;
  padding: 2px 10px;
  background: var(--nds-dock-preset-card);
  font:
    12px/20px system-ui,
    sans-serif;
}
.theme-file-group-title {
  font:
    600 12px/20px system-ui,
    sans-serif;
  margin: 8px 0 4px 8px;
}
.theme-file-exports {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.theme-file-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  min-width: 0;
  min-height: 58px;
  padding: 8px 12px;
  border: 0;
  border-radius: 12px;
  color: inherit;
  background: var(--nds-dock-preset-card);
  text-align: left;
  font: inherit;
  cursor: pointer;
}
.theme-file-card strong {
  font:
    600 14px/22px system-ui,
    sans-serif;
}
.theme-file-card small {
  font:
    12px/20px system-ui,
    sans-serif;
  opacity: 0.8;
}
.theme-file-card:hover {
  box-shadow: inset 0 0 0 1px #4789ff;
}
.theme-file-card:focus-visible,
.theme-file-confirm button:focus-visible {
  outline: 2px solid #4789ff;
  outline-offset: -2px;
}
.theme-file-import {
  width: 100%;
  min-height: 48px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.theme-file-card:disabled {
  cursor: not-allowed;
  opacity: 0.65;
}
.theme-file-confirm {
  border-radius: 12px;
  background: var(--nds-dock-preset-card);
  margin-top: 8px;
  padding: 8px 12px;
}
.theme-file-confirm p,
.theme-file-feedback {
  margin: 0;
  font:
    12px/20px system-ui,
    sans-serif;
}
.theme-file-feedback {
  margin: 8px 8px 0;
}
.theme-file-confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 8px;
}
.theme-file-confirm button {
  border: 1px solid currentColor;
  border-radius: 8px;
  padding: 4px 12px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.theme-file-confirm .theme-file-primary {
  background: #0052d9;
  border-color: #0052d9;
  color: #fff;
}
</style>
