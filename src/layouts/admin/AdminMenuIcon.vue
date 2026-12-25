<template>
  <component :is="icon" size="var(--nds-admin-chrome-icon-size)" :data-admin-menu-icon="menuKey" aria-hidden="true" />
</template>

<script setup lang="ts">
import { AppIcon, DashboardIcon, ExtensionIcon } from 'tdesign-icons-vue-next';
import { computed } from 'vue';

const props = defineProps<{ menuKey: string }>();

// Shared by horizontal and vertical TDesign menu slots; no icon semantics in the pure menu slicer.
const icon = computed(() => {
  if (props.menuKey.includes('dashboard')) return DashboardIcon;
  if (props.menuKey.includes('plugin')) return ExtensionIcon;
  return AppIcon;
});
</script>
