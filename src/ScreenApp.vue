<template>
  <component :is="shellComponent"><router-view v-if="routeAllowed" />
    <div v-else role="status" data-testid="access-pending">正在校验访问权限</div></component>
  <LazyCopilotDrawer v-if="aiDrawerMounted && auth.canCapability('ai:open') && (auth.mode === 'demo' || routeAllowed)" />
</template>
<script setup lang="ts">
import { computed, defineAsyncComponent, inject, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from './stores/auth';
import BlankShell from './layouts/blank/BlankShell.vue';
import ScreenShell from './layouts/screen/ScreenShell.vue';
import { useShellStateStore } from './stores/shell';
import type { createScreenProductThemeController } from '@nds/theme-runtime/screen';
import { aiDrawerMounted, aiDrawerOpen } from './ai/entry';
import { selectShell } from './config/shell-selection';

const route = useRoute();
const auth=useAuthStore();
// Only the explicitly synthetic demo keeps its transient view during a local topology refresh.
const routeAllowed=computed(()=>auth.routeAllowed(route)||(auth.mode==='demo'&&auth.accessState.status==='loading'));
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
