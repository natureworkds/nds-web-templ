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
      :style="{ width: `${railWidth}px` }"
      aria-label="一级模块导航"
      data-testid="admin-dual-rail"
    >
      <div v-if="showSiderBrand" class="admin-rail-brand" data-testid="admin-rail-brand">
        <t-tooltip content="TDesign Starter · 首页" placement="right">
          <button
            type="button"
            aria-label="TDesign Starter 首页"
            class="admin-rail-home"
            data-testid="host-brand"
            @click="router.push({ name: DEFAULT_HOME_ROUTE_NAME })"
          >
            <BrandMark :mode="layoutStore.resolvedSideMode" compact decorative />
          </button>
        </t-tooltip>
      </div>
      <div class="admin-rail-list">
        <t-tooltip v-for="item in railItems" :key="item.key" :content="item.label" placement="right">
          <button
            type="button"
            class="admin-rail-item w-full text-xs border-0 cursor-pointer transition-colors shrink-0"
            :class="
              activeRootKey === item.key
                ? 'bg-[var(--nds-rail-active-bg)] text-[var(--nds-rail-active-text)] font-semibold'
                : 'bg-transparent text-[var(--td-text-color-secondary)] hover:bg-[var(--td-bg-color-container-hover)]'
            "
            :aria-label="item.label"
            :aria-current="activeRootKey === item.key ? 'true' : undefined"
            :data-testid="`rail-item-${item.key}`"
            @click="navigateTo(item.target)"
          >
            <AdminMenuIcon :menu-key="item.key" :icon-name="item.icon" />
            <span v-if="layoutStore.showRailTitle" class="admin-rail-label">{{ item.shortLabel || item.label }}</span>
          </button>
        </t-tooltip>
      </div>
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
        <template v-if="showSiderBrand" #logo>
          <div
            v-if="showDualRail"
            class="admin-module-heading"
            :class="{ 'admin-module-heading-compact': layoutStore.resolvedSidebarCompact }"
            :style="layoutStore.resolvedSidebarCompact ? { marginInline: 'var(--td-comp-margin-xs)' } : undefined"
            data-testid="admin-module-heading"
          >
            <t-tooltip :content="activeRootLabel" placement="right">
              <span class="admin-module-title" :aria-label="activeRootLabel">
                {{ layoutStore.resolvedSidebarCompact ? activeRootShortLabel : activeRootLabel }}
              </span>
            </t-tooltip>
          </div>
          <div
            v-else
            class="flex items-center gap-2 px-2 cursor-pointer select-none overflow-hidden"
            data-testid="host-brand"
            @click="router.push({ name: DEFAULT_HOME_ROUTE_NAME })"
          >
            <BrandMark :mode="layoutStore.resolvedSideMode" :compact="layoutStore.resolvedSidebarCompact" />
          </div>
        </template>

        <AdminMenuItems :items="sideItems" />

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
import AdminMenuItems from './AdminMenuItems.vue';
import AdminMenuIcon from './AdminMenuIcon.vue';
import { MenuFoldIcon, MenuUnfoldIcon } from 'tdesign-icons-vue-next';
import { useWindowScroll } from '@vueuse/core';
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { DEFAULT_HOME_ROUTE_NAME } from '../../router/modules/base';
import { useLayoutStore } from '../../stores/layout';
import { menuEntries, routeTargetPath, type NavTarget, type NavViewItem } from '@nds/shell/navigation';

const props = defineProps<{
  headerScope: 'full-width' | 'content-only';
  showDualRail: boolean;
  showSubSider: boolean;
  railItems: readonly NavViewItem[];
  sideItems: readonly NavViewItem[];
  activeRootKey: string;
  activeRootLabel: string;
  activeLeafKey: string;
}>();

const router = useRouter();
const layoutStore = useLayoutStore();
const showSiderBrand = computed(() => props.headerScope === 'content-only' || !layoutStore.showHeader);
const railWidth = computed(() =>
  layoutStore.showRailTitle ? Math.max(88, layoutStore.layoutExt.railWidth) : layoutStore.layoutExt.railWidth
);
const activeRootShortLabel = computed(
  () => props.railItems.find(item => item.key === props.activeRootKey)?.shortLabel || props.activeRootLabel
);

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

const entries = computed(() => menuEntries(props.sideItems));
watch(
  () => [props.activeLeafKey, layoutStore.menuAutoCollapsed, entries.value] as const,
  ([active, mutex, leaves]) => {
    const ancestors = leaves.find(leaf => leaf.key === active)?.parents.map(parent => parent.key) ?? [];
    const valid = new Set(leaves.flatMap(leaf => leaf.parents.map(parent => parent.key)));
    // Preserve manual choices and reveal only the ancestors of the destination.
    expandedKeys.value = mutex
      ? ancestors
      : [...new Set([...expandedKeys.value.filter(key => valid.has(key)), ...ancestors])];
  },
  { immediate: true }
);

const leafTargetMap = computed(() => new Map(entries.value.map(item => [item.key, item.target])));

function navigateTo(target?: NavTarget) {
  const path = routeTargetPath(target);
  if (path) void router.push(path);
}

function onMenuSelect(value: string | number) {
  navigateTo(leafTargetMap.value.get(String(value)));
}
</script>

<style scoped lang="less">
.admin-rail-brand {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: var(--nds-header-height);
  flex-shrink: 0;
  box-sizing: border-box;
  border-bottom: 1px solid var(--td-component-stroke);
}
.admin-rail-home {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  border-radius: var(--td-radius-default);
}
.admin-rail-home:hover {
  background: var(--td-bg-color-container-hover);
}
.admin-rail-home:focus-visible,
.admin-rail-item:focus-visible {
  outline: 2px solid var(--td-brand-color);
  outline-offset: -2px;
}
.admin-rail-list {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  min-height: 0;
  padding: var(--nds-rail-padding-block) var(--nds-rail-padding-inline);
  gap: var(--nds-rail-row-gap);
  overflow-y: auto;
}
.admin-rail-item {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--td-comp-margin-xs);
  height: var(--nds-rail-row-height);
  padding-block: 0;
  padding-inline: 2px;
  border-radius: var(--td-radius-default);
}
.admin-rail-item svg {
  flex-shrink: 0;
}
.admin-rail-label,
.admin-module-title {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.admin-module-heading {
  flex: 1;
  min-width: 0;
  margin-right: var(--td-comp-margin-s);
  font: var(--td-font-body-large);
  font-weight: 600;
  color: var(--td-text-color-primary);
}
.admin-module-title {
  display: block;
}
.admin-module-heading-compact {
  text-align: center;
  font-size: clamp(12px, var(--td-font-size-body-medium), 14px);
}

/* Use the same dark palette as TDesign Menu, including an independent dark side on light pages. */
.admin-sider-theme[data-sidebar-theme='dark'] {
  --nds-rail-active-bg: var(--td-brand-color);
  --nds-rail-active-text: var(--td-text-color-anti);
  --td-bg-color-container: var(--td-gray-color-13);
  --td-bg-color-container-hover: var(--td-gray-color-10);
  --td-component-stroke: var(--td-gray-color-10);
  --td-text-color-primary: var(--td-font-white-1);
  --td-text-color-secondary: var(--td-font-white-2);
}
</style>
