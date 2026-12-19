<template>
  <div class="nds-host-shell" data-testid="host-c-root">
    <header class="nds-host-header">
      <div class="font-semibold text-base" data-testid="host-title">NDS 3.0 M0 Host C</div>
      <div class="flex items-center gap-2">
        <t-button theme="primary" size="small" data-testid="open-ai-btn" @click="openAiAssistant()">
          打开 AI 助手
        </t-button>
      </div>
    </header>
    <main class="p-4 flex-1">
      <router-view />
    </main>
    <LazyAssistantDrawer v-if="aiDrawerOpen" />
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
import { aiDrawerOpen, openAiAssistant } from './ai/entry';

const LazyAssistantDrawer = defineAsyncComponent(() => import('./ai/components/M0AssistantDrawer.vue'));
</script>
