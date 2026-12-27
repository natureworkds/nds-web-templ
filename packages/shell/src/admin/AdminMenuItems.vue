<template>
  <template v-for="item in items" :key="item.key">
    <t-submenu
      v-if="item.children?.length"
      :value="item.key"
      :title="item.label"
      :data-testid="prefix + 'submenu-' + item.key"
    >
      <template v-if="!nested || item.icon" #icon>
        <AdminMenuIcon :menu-key="item.key" :icon-name="item.icon" />
      </template>
      <AdminMenuItems :items="item.children" :top="top" nested />
    </t-submenu>
    <t-menu-item v-else :value="item.key" :data-testid="prefix + 'nav-item-' + item.key">
      <template v-if="!nested || item.icon" #icon>
        <AdminMenuIcon :menu-key="item.key" :icon-name="item.icon" />
      </template>
      {{ item.label }}
      <span v-if="item.target?.type === 'external'" :title="item.target.open === 'new-tab' ? '新窗口打开外部链接' : '当前窗口打开外部链接'" class="nds-admin-external-mark" aria-hidden="true">{{ item.target.open === 'new-tab' ? '↗' : '↪' }}</span>
    </t-menu-item>
  </template>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import AdminMenuIcon from './AdminMenuIcon.vue';
import type { NavViewItem } from '@nds/shell/navigation';

const props = defineProps<{ items: readonly NavViewItem[]; top?: boolean; nested?: boolean }>();
const prefix = computed(() => (props.top ? 'top-' : ''));
</script>

<style scoped>
.nds-admin-external-mark { margin-inline-start: .35em; color: var(--td-text-color-secondary); }
</style>
