<template>
  <div class="w-full h-full flex flex-col p-6 box-border gap-4" data-testid="screen-command-page">
    <header class="flex items-center justify-between px-4 py-3 rounded border border-[var(--nds-panel-border)] bg-[var(--nds-panel-bg)]">
      <div class="text-lg font-semibold">NDS 3.0 态势指挥大屏（{{ shellState.screenMode }}）</div>
      <div class="flex items-center gap-3">
        <span class="text-xs text-[var(--td-text-color-secondary)]" data-testid="screen-session-counter">
          Session Counter: {{ shellState.sessionCounter }}
        </span>
        <t-select
          v-model="selectedLayer"
          size="small"
          class="w-40"
          :popup-props="{ attach: popupAttach }"
          data-testid="screen-layer-select"
        >
          <t-option value="gis" label="矢量底图" />
          <t-option value="satellite" label="卫星影像" />
          <t-option value="traffic" label="实时路网" />
        </t-select>
        <t-button size="small" theme="primary" data-testid="screen-open-dialog" @click="dialogVisible = true">
          打开大屏弹窗
        </t-button>
      </div>
    </header>

    <div class="flex-1 grid grid-cols-12 gap-4 min-h-0">
      <section class="col-span-3 p-4 rounded border border-[var(--nds-panel-border)] bg-[var(--nds-panel-bg)]">
        <div class="text-sm font-medium mb-2">左侧 HUD 面板</div>
        <div class="text-xs text-[var(--td-text-color-secondary)]">当前底图图层：{{ selectedLayer }}</div>
      </section>
      <section class="col-span-6 p-4 rounded border border-[var(--nds-panel-border)] bg-[var(--nds-panel-bg)] flex items-center justify-center">
        <div class="text-center">
          <div class="text-base font-semibold">底图 / WebGL 画布槽位</div>
          <div class="text-xs text-[var(--td-text-color-secondary)] mt-1">
            scale 模式按 1920×1080 等比缩放；fluid-hud 模式保持物理像素铺满
          </div>
        </div>
      </section>
      <section class="col-span-3 p-4 rounded border border-[var(--nds-panel-border)] bg-[var(--nds-panel-bg)]">
        <div class="text-sm font-medium mb-2">右侧 HUD 面板</div>
        <t-button size="small" variant="outline" data-testid="screen-inc-session" @click="shellState.incrementSessionCounter()">
          跨 Shell 状态 +1
        </t-button>
      </section>
    </div>

    <t-dialog
      v-model:visible="dialogVisible"
      header="大屏暗色域弹窗验证 (R13)"
      :attach="popupAttach"
      data-testid="screen-dialog"
    >
      <div class="text-sm" data-testid="screen-dialog-content">
        当前模式：{{ shellState.screenMode }} · 弹层挂载于 [data-shell='screen'] 暗色主题域内
      </div>
    </t-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useShellStateStore } from '../../stores/shell';

const shellState = useShellStateStore();
const selectedLayer = ref('gis');
const dialogVisible = ref(false);
const popupAttach = () => (document.querySelector("[data-shell='screen']") as HTMLElement) || document.body;
</script>
