<template>
  <div class="min-h-screen flex flex-col bg-[var(--td-bg-color-page)]" data-shell="admin" data-testid="admin-shell">
    <header
      class="h-[var(--nds-header-height)] px-5 bg-[var(--td-bg-color-container)] border-b border-[var(--nds-panel-border)] flex items-center justify-between"
    >
      <div class="flex items-center gap-3">
        <span class="font-semibold text-base" data-testid="host-brand">NDS Web Templ 3.0</span>
        <t-tag size="small" theme="primary" variant="light">TDesign + AI Native</t-tag>
      </div>
      <div class="flex items-center gap-2">
        <t-button size="small" theme="primary" data-testid="open-copilot-btn" @click="openAiAssistant()">
          AI 助手
        </t-button>
      </div>
    </header>
    <div class="flex flex-1 min-h-0">
      <aside
        class="w-[var(--nds-sider-width)] bg-[var(--td-bg-color-container)] border-r border-[var(--nds-panel-border)] p-3 flex flex-col gap-1"
      >
        <t-button
          block
          variant="text"
          class="justify-start"
          data-testid="nav-home"
          @click="router.push('/')"
        >
          工作台首页
        </t-button>
        <t-button
          block
          variant="text"
          class="justify-start"
          data-testid="nav-detail"
          @click="router.push('/workspace/detail/42')"
        >
          深链接详情页 (#42)
        </t-button>
      </aside>
      <main class="flex-1 p-5 overflow-auto">
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { openAiAssistant } from '../../ai/entry';

const router = useRouter();
</script>
