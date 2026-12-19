<template>
  <t-drawer v-model:visible="aiDrawerOpen" header="NDS 3.0 AI 助手" size="420px">
    <div class="flex flex-col gap-3" data-testid="copilot-drawer">
      <t-tag theme="primary" variant="light" data-testid="copilot-status">
        {{ ready ? 'ChatEngine 已按需就绪' : '正在按需加载 @tdesign-vue-next/chat...' }}
      </t-tag>
      <div class="text-xs text-[var(--td-text-color-secondary)]">
        当前处于 M1 基线阶段：已启用宿主独占懒加载与熔断隔离，完整对话卡片与高危确认将在 M4 联调。
      </div>
      <div v-if="aiPresetPrompt" class="nds-card text-sm">预置提示词：{{ aiPresetPrompt }}</div>
    </div>
  </t-drawer>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { aiDrawerOpen, aiPresetPrompt } from '../entry';
import { ensureChatEngineLoaded } from '../engine';

const ready = ref(false);

onMounted(async () => {
  await ensureChatEngineLoaded();
  ready.value = true;
});
</script>
