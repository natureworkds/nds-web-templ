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
import { aiDrawerMounted, aiDrawerOpen } from './ai/entry';
import { selectShell } from './config/shell-selection';

const route = useRoute();
const shell = useShellStateStore();
const theme = inject<ReturnType<typeof createScreenProductThemeController>>('nds-screen-product-theme');
if (!theme) throw new Error('Screen product theme owner unavailable');
const selection = computed(() => selectShell(route.meta, 'screen'));
const active = computed(() => selection.value.kind === 'render' && selection.value.id === 'screen' ? 'screen' : 'blank');
watch(active, (value, prior) => {
  if (prior && prior !== value) aiDrawerOpen.value = false;
  shell.setActiveShell(value);
  shell.setThemeMode(value === 'screen' ? 'dark' : 'light');
  theme.apply(value);
}, { immediate: true, flush: 'sync' });
const shellComponent = computed(() => active.value === 'blank' ? BlankShell : ScreenShell);
const LazyCopilotDrawer = defineAsyncComponent(() => import('./ai/components/CopilotDrawer.vue'));
</script>
