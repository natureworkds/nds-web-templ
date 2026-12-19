<template>
  <div class="flex flex-col gap-4" data-testid="home-page">
    <div class="nds-card flex flex-col gap-2">
      <h2 class="m-0 text-lg font-semibold">NDS 3.0 纯净宿主基线（M1）</h2>
      <p class="m-0 text-sm text-[var(--td-text-color-secondary)]">
        单一 TDesign 生态 · 纯 Less + CSS Variables · 显式模块化路由 · @nds/plugin-sdk 强类型契约
      </p>
      <div class="flex flex-wrap gap-2 mt-2">
        <t-tag theme="success" variant="light" data-testid="runtime-origins-tag">
          Origins: {{ originSummary }}
        </t-tag>
        <t-tag theme="primary" variant="light" data-testid="plugin-count-tag">
          Active Plugins: {{ pluginCount }}
        </t-tag>
      </div>
    </div>

    <div class="nds-card flex items-center gap-3">
      <t-button theme="primary" data-testid="goto-detail-btn" @click="router.push('/workspace/detail/42')">
        打开深链接页面 /workspace/detail/42
      </t-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { useRouter } from 'vue-router';
import { getRuntimeConfig } from '../../config/runtime';
import type { PluginHost } from '../../plugins/host/plugin-host';

const router = useRouter();
const host = inject<PluginHost>('nds-plugin-host');
const runtimeConfig = getRuntimeConfig();

const originSummary = computed(() => runtimeConfig.origins.map(o => o.tag).join(', '));
const pluginCount = computed(() => host?.activeMap.size ?? 0);
</script>
