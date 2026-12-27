<template>
  <component :is="shellComponent">
    <router-view />
  </component>
  <LazyCopilotDrawer v-if="aiDrawerMounted" />
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, watch } from 'vue';
import { useRoute } from 'vue-router';
import AdminShell from './layouts/admin/AdminShell.vue';
import BlankShell from './layouts/blank/BlankShell.vue';
import ScreenShell from './layouts/screen/ScreenShell.vue';
import { useLayoutStore } from './stores/layout';
import { aiDrawerMounted, aiDrawerOpen } from './ai/entry';
import { productKind } from './config/product';
import { selectShell } from './config/shell-selection';

const route = useRoute();
const layoutStore = useLayoutStore();
const selection = computed(() => selectShell(route.meta, productKind));
const activeId = computed(() => selection.value.kind === 'render' ? selection.value.id : 'blank');
watch(activeId, (id, prior) => {
  if (prior && id !== prior) aiDrawerOpen.value = false;
  layoutStore.setActiveShell(selection.value.kind === 'render' ? selection.value.capability : 'blank');
}, { immediate: true, flush: 'sync' });
const LazyCopilotDrawer = defineAsyncComponent(() => import('./ai/components/CopilotDrawer.vue'));
const PortalShell = defineAsyncComponent(() => import('./layouts/custom/PortalShell.vue'));
const components = { admin: AdminShell, screen: ScreenShell, blank: BlankShell, portal: PortalShell };
const shellComponent = computed(() => components[activeId.value]);
</script>
