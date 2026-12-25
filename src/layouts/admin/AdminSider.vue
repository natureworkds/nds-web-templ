<template>
  <div
    class="flex shrink-0 admin-sider-theme"
    :data-sidebar-theme="layoutStore.resolvedSideMode"
    :class="layoutStore.isSidebarFixed ? 'sticky self-start' : ''"
    :style="stickyStyle"
  >
    <!-- Dual-column narrow rail (semantic list + t-tooltip) -->
    <nav
      v-if="showDualRail"
      class="admin-rail bg-[var(--td-bg-color-container)] border-r border-[var(--td-component-stroke)] flex flex-col items-center shrink-0"
      :style="{ width: `${layoutStore.layoutExt.railWidth}px` }"
      data-testid="admin-dual-rail"
    >
      <t-button
        v-if="headerScope === 'content-only'"
        variant="text"
        shape="square"
        aria-label="首页"
        class="admin-rail-home w-8 h-8"
        @click="router.push({ name: DEFAULT_HOME_ROUTE_NAME })"
      >
        <BrandMark :mode="layoutStore.resolvedSideMode" compact decorative />
      </t-button>
      <t-tooltip v-for="item in railItems" :key="item.key" :content="item.label" placement="right">
        <button
          type="button"
          class="admin-rail-item w-full px-1 text-xs border-0 cursor-pointer transition-colors shrink-0"
          :class="
            activeRootKey === item.key
              ? 'bg-[var(--nds-rail-active-bg)] text-[var(--nds-rail-active-text)] font-semibold'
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
      :data-side-mode="layoutStore.resolvedSideMode"
    >
      <t-menu
        :theme="layoutStore.resolvedSideMode"
        :collapsed="layoutStore.resolvedSidebarCompact"
        :value="activeLeafKey"
        :expanded="expandedKeys"
        :expand-mutex="layoutStore.menuAutoCollapsed"
        :width="[layoutStore.layoutExt.subSiderWidth, 'var(--nds-collapsed-width)']"
        @expand="(val: Array<string | number>) => (expandedKeys = val.map(String))"
        @change="onMenuSelect"
      >
        <template v-if="headerScope === 'content-only'" #logo>
          <div
            class="flex items-center gap-2 px-2 cursor-pointer select-none overflow-hidden"
            data-testid="host-brand"
            @click="router.push({ name: DEFAULT_HOME_ROUTE_NAME })"
          >
            <BrandMark :mode="layoutStore.resolvedSideMode" :compact="layoutStore.resolvedSidebarCompact" />
          </div>
        </template>

        <template v-for="item in sideItems" :key="item.key">
          <t-submenu v-if="item.children?.length" :value="item.key" :title="item.label">
            <template #icon>
              <AdminMenuIcon :menu-key="item.key" />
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
              <AdminMenuIcon :menu-key="item.key" />
            </template>
            {{ item.label }}
          </t-menu-item>
        </template>

        <template #operations>
          <div class="flex items-center justify-between w-full px-1 text-xs">
            <t-button
              variant="text"
              shape="square"
              aria-label="折叠或展开侧栏"
              class="w-8 h-8 shrink-0"
              data-testid="sider-collapse-btn"
              @click="layoutStore.toggleSidebarCompact()"
            >
              <template #icon>
                <component
                  :is="layoutStore.resolvedSidebarCompact ? MenuUnfoldIcon : MenuFoldIcon"
                  size="var(--nds-admin-chrome-icon-size)"
                />
              </template>
            </t-button>
            <span v-if="!layoutStore.resolvedSidebarCompact">NDS Starter v3.0</span>
          </div>
        </template>
      </t-menu>
    </aside>
  </div>
</template>

<script setup lang="ts">
import BrandMark from './BrandMark.vue';
import AdminMenuIcon from './AdminMenuIcon.vue';
import { MenuFoldIcon, MenuUnfoldIcon } from 'tdesign-icons-vue-next';
import { useWindowScroll } from '@vueuse/core';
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

const { y: scrollY } = useWindowScroll();
const stickyStyle = computed(() => {
  if (!layoutStore.isSidebarFixed) return undefined;
  const hasHeader = props.headerScope === 'full-width' && layoutStore.showHeader;
  const fixed = hasHeader && layoutStore.isHeaderFixed;
  // A scrolling header only occupies the part that is still visible.
  const offset = fixed
    ? 'var(--nds-header-height)'
    : hasHeader
      ? `max(0px, var(--nds-header-height) - ${Math.max(0, scrollY.value)}px)`
      : '0px';
  return { top: fixed ? offset : '0px', height: `calc(100vh - ${offset})` };
});

const expandedKeys = ref<string[]>([]);

watch(
  () => [props.activeRootKey, layoutStore.menuAutoCollapsed, props.sideItems] as const,
  ([active, mutex, items]) => {
    const keys = items.filter(i => i.children?.length).map(i => i.key);
    expandedKeys.value = mutex
      ? keys.filter(k => k === active)
      : [...new Set([...expandedKeys.value.filter(k => keys.includes(k)), ...keys])];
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

function navigateTo(path?: string) {
  if (path) void router.push(path);
}

function onMenuSelect(value: string | number) {
  const path = leafPathMap.value.get(String(value));
  if (path) void router.push(path);
}
</script>

<style scoped lang="less">
.admin-rail {
  padding: 12px 8px;
  gap: 8px;
}
.admin-rail-home {
  margin-bottom: 8px;
}
.admin-rail-item {
  padding-block: 8px;
  border-radius: var(--td-radius-default);
}

/* The NDS rail follows the same row geometry as its adjacent Tencent Cloud menu. */
[data-admin-preset='tencent-cloud'] .admin-rail {
  padding: 0;
  gap: 0;
  .admin-rail-home {
    margin-block: calc((var(--nds-header-height) - 32px) / 2);
  }
  .admin-rail-item {
    padding-block: 0;
    height: var(--td-comp-size-xl);
  }
}

/* Use the same dark palette as TDesign Menu, including an independent dark side on light pages. */
.admin-sider-theme[data-sidebar-theme='dark'] {
  --td-bg-color-container: var(--td-gray-color-13);
  --td-bg-color-container-hover: var(--td-gray-color-10);
  --td-component-stroke: var(--td-gray-color-10);
  --td-text-color-primary: var(--td-font-white-1);
  --td-text-color-secondary: var(--td-font-white-2);
}
</style>
