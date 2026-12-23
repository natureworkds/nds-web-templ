<template>
  <div class="flex shrink-0" :class="layoutStore.isSidebarFixed ? 'sticky top-0 h-screen' : ''">
    <!-- Dual-column narrow rail (semantic list + t-tooltip) -->
    <nav
      v-if="showDualRail"
      class="bg-[var(--td-bg-color-container)] border-r border-[var(--td-component-stroke)] py-3 px-2 flex flex-col items-center gap-2 shrink-0"
      :style="{ width: `${layoutStore.layoutExt.railWidth}px` }"
      data-testid="admin-dual-rail"
    >
      <div
        v-if="headerScope === 'content-only'"
        class="w-8 h-8 mb-2 rounded bg-[var(--td-brand-color)] text-white text-xs font-bold flex items-center justify-center cursor-pointer"
        @click="router.push({ name: DEFAULT_HOME_ROUTE_NAME })"
      >
        T
      </div>
      <t-tooltip v-for="item in railItems" :key="item.key" :content="item.label" placement="right">
        <button
          type="button"
          class="w-full py-2 px-1 rounded text-xs border-0 cursor-pointer transition-colors"
          :class="
            activeRootKey === item.key
              ? 'bg-[var(--td-brand-color-light)] text-[var(--td-brand-color)] font-semibold'
              : 'bg-transparent text-[var(--td-text-color-secondary)] hover:bg-[var(--td-bg-color-container-hover)]'
          "
          :data-testid="`rail-item-${item.key}`"
          @click="navigateTo(item.path)"
        >
          {{ layoutStore.layoutExt.showRailTitle ? item.shortLabel || item.label.slice(0, 2) : item.label.slice(0, 1) }}
        </button>
      </t-tooltip>
    </nav>

    <!-- Official TDesign t-menu Sider -->
    <aside
      v-if="showSubSider"
      class="bg-[var(--td-bg-color-container)] border-r border-[var(--td-component-stroke)] flex flex-col shrink-0"
      data-testid="admin-sider"
    >
      <t-menu
        :theme="layoutStore.resolvedMode"
        :collapsed="layoutStore.isSidebarCompact"
        :value="activeLeafKey"
        :expanded="expandedKeys"
        :width="`${layoutStore.layoutExt.subSiderWidth}px`"
        @expand="(val: Array<string | number>) => (expandedKeys = val.map(String))"
        @change="onMenuSelect"
      >
        <template v-if="headerScope === 'content-only'" #logo>
          <div
            class="flex items-center gap-2 px-2 cursor-pointer select-none overflow-hidden"
            data-testid="host-brand"
            @click="router.push({ name: DEFAULT_HOME_ROUTE_NAME })"
          >
            <span class="w-6 h-6 rounded bg-[var(--td-brand-color)] text-white text-xs font-bold flex items-center justify-center shrink-0">
              T
            </span>
            <span
              v-if="!layoutStore.isSidebarCompact"
              class="font-semibold text-base tracking-tight text-[var(--td-text-color-primary)] whitespace-nowrap"
            >
              TDesign Starter
            </span>
          </div>
        </template>

        <template v-for="item in sideItems" :key="item.key">
          <t-submenu v-if="item.children?.length" :value="item.key" :title="item.label">
            <template #icon>
              <component :is="resolveGroupIcon(item.key)" />
            </template>
            <t-menu-item
              v-for="child in item.children"
              :key="child.key"
              :value="child.key"
              :data-testid="`nav-item-${child.key}`"
            >
              {{ child.label }}
            </t-menu-item>
          </t-submenu>
          <t-menu-item v-else :value="item.key" :data-testid="`nav-item-${item.key}`">
            <template #icon>
              <component :is="resolveGroupIcon(item.key)" />
            </template>
            {{ item.label }}
          </t-menu-item>
        </template>

        <template #operations>
          <div class="flex items-center justify-between w-full px-1 text-xs text-[var(--td-text-color-placeholder)]">
            <span v-if="!layoutStore.isSidebarCompact">NDS Starter v3.0</span>
          </div>
        </template>
      </t-menu>
    </aside>
  </div>
</template>

<script setup lang="ts">
import { AppIcon, DashboardIcon, ExtensionIcon } from 'tdesign-icons-vue-next';
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { DEFAULT_HOME_ROUTE_NAME } from '../../router/modules/base';
import { useLayoutStore } from '../../stores/layout';
import type { NavMenuItem } from './use-menu-slicer';

const props = defineProps<{
  headerScope: 'full-width' | 'content-only';
  showDualRail: boolean;
  showSubSider: boolean;
  railItems: NavMenuItem[];
  sideItems: NavMenuItem[];
  activeRootKey: string;
  activeLeafKey: string;
}>();

const router = useRouter();
const layoutStore = useLayoutStore();

const expandedKeys = ref<string[]>([]);

watch(
  () => props.sideItems.filter(i => i.children?.length).map(i => i.key),
  keys => {
    const merged = new Set(expandedKeys.value);
    for (const k of keys) merged.add(k);
    expandedKeys.value = [...merged];
  },
  { immediate: true }
);

const leafPathMap = computed(() => {
  const map = new Map<string, string>();
  for (const item of props.sideItems) {
    if (item.path) map.set(item.key, item.path);
    for (const child of item.children ?? []) {
      if (child.path) map.set(child.key, child.path);
    }
  }
  return map;
});

function resolveGroupIcon(key: string) {
  if (key.includes('dashboard')) return DashboardIcon;
  if (key.includes('plugin')) return ExtensionIcon;
  return AppIcon;
}

function navigateTo(path?: string) {
  if (path) void router.push(path);
}

function onMenuSelect(value: string | number) {
  const path = leafPathMap.value.get(String(value));
  if (path) void router.push(path);
}
</script>
