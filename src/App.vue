<template>
  <component :is="shellComponent">
    <router-view v-if="routeAllowed" />
    <div v-else role="status" data-testid="access-pending">正在校验访问权限</div>
  </component>
  <LazyCopilotDrawer v-if="aiDrawerMounted && auth.canCapability('ai:open') && (auth.mode === 'demo' || routeAllowed)" />
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from './stores/auth';
import AdminShell from './layouts/admin/AdminShell.vue';
import BlankShell from './layouts/blank/BlankShell.vue';
import ScreenShell from './layouts/screen/ScreenShell.vue';
import { useLayoutStore } from './stores/layout';
import { aiDrawerMounted, aiDrawerOpen } from './ai/entry';
import { productKind } from './config/product';
import { selectShell } from './config/shell-selection';

const route = useRoute();
const auth=useAuthStore();
// Only the explicitly synthetic demo keeps its transient view during a local topology refresh.
const routeAllowed=computed(()=>auth.routeAllowed(route)||(auth.mode==='demo'&&auth.accessState.status==='loading'));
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
