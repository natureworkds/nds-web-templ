<template>
  <template v-for="item in items" :key="item.key">
    <t-submenu
      v-if="item.children?.length"
      :value="item.key"
      :title="item.label"
      :data-testid="prefix + 'submenu-' + item.key"
    >
      <template v-if="!nested" #icon><AdminMenuIcon :menu-key="item.key" /></template>
      <AdminMenuItems :items="item.children" :top="top" nested />
    </t-submenu>
    <t-menu-item v-else :value="item.key" :data-testid="prefix + 'nav-item-' + item.key">
      <template v-if="!nested" #icon><AdminMenuIcon :menu-key="item.key" /></template>
      {{ item.label }}
    </t-menu-item>
  </template>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import AdminMenuIcon from './AdminMenuIcon.vue';
import type { NavMenuItem } from './use-menu-slicer';

const props = defineProps<{ items: NavMenuItem[]; top?: boolean; nested?: boolean }>();
const prefix = computed(() => (props.top ? 'top-' : ''));
</script>
