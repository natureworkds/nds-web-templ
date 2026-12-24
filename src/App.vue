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
import { aiDrawerMounted } from './ai/entry';

const route = useRoute();
const layoutStore = useLayoutStore();
watch(
  () => route.meta.shell,
  shell => layoutStore.setActiveShell(shell === 'screen' || shell === 'blank' ? shell : 'admin'),
  { immediate: true, flush: 'sync' }
);
const LazyCopilotDrawer = defineAsyncComponent(() => import('./ai/components/CopilotDrawer.vue'));

const shellComponent = computed(() => {
  if (route.meta.shell === 'screen') return ScreenShell;
  if (route.meta.shell === 'blank') return BlankShell;
  return AdminShell;
});
</script>
