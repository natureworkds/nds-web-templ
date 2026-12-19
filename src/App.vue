<template>
  <component :is="shellComponent">
    <router-view />
  </component>
  <LazyCopilotDrawer v-if="aiDrawerOpen" />
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue';
import { useRoute } from 'vue-router';
import AdminShell from './layouts/admin/AdminShell.vue';
import BlankShell from './layouts/blank/BlankShell.vue';
import { aiDrawerOpen } from './ai/entry';

const route = useRoute();
const LazyCopilotDrawer = defineAsyncComponent(() => import('./ai/components/CopilotDrawer.vue'));

const shellComponent = computed(() => (route.meta.shell === 'blank' ? BlankShell : AdminShell));
</script>
