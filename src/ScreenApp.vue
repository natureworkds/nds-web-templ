<template>
  <component :is="shellComponent"><router-view /></component>
  <LazyCopilotDrawer v-if="aiDrawerMounted" />
</template>
<script setup lang="ts">
import { computed, defineAsyncComponent, inject, watch } from 'vue';
import { useRoute } from 'vue-router';
import BlankShell from './layouts/blank/BlankShell.vue';
import ScreenShell from './layouts/screen/ScreenShell.vue';
import { useShellStateStore } from './stores/shell';
import type { createScreenProductThemeController } from '@nds/theme-runtime/screen';
import { aiDrawerMounted } from './ai/entry';

const route = useRoute();
const shell = useShellStateStore();
const theme = inject<ReturnType<typeof createScreenProductThemeController>>('nds-screen-product-theme');
if (!theme) throw new Error('Screen product theme owner unavailable');
watch(() => route.meta.shell, value => {
  const active = value === 'blank' ? 'blank' : 'screen';
  shell.setActiveShell(active);
  shell.setThemeMode(active === 'screen' ? 'dark' : 'light');
  theme.apply(active);
}, { immediate: true, flush: 'sync' });
const shellComponent = computed(() => route.meta.shell === 'blank' ? BlankShell : ScreenShell);
const LazyCopilotDrawer = defineAsyncComponent(() => import('./ai/components/CopilotDrawer.vue'));
</script>
