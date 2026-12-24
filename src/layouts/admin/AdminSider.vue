<template>
  <div
    class="flex shrink-0 admin-sider-theme"
    :data-sidebar-theme="layoutStore.resolvedSideMode"
    :class="layoutStore.isSidebarFixed ? 'sticky self-start' : ''"
    :style="
      layoutStore.isSidebarFixed
        ? {
            top:
              headerScope === 'full-width' && layoutStore.showHeader && layoutStore.isHeaderFixed
                ? 'var(--nds-header-height)'
                : '0',
            height:
              headerScope === 'full-width' && layoutStore.showHeader
                ? 'calc(100vh - var(--nds-header-height))'
                : '100vh'
          }
        : undefined
    "
  >
    <!-- Dual-column narrow rail (semantic list + t-tooltip) -->
    <nav
      v-if="showDualRail"
      class="bg-[var(--td-bg-color-container)] border-r border-[var(--td-component-stroke)] py-3 px-2 flex flex-col items-center gap-2 shrink-0"
      :style="{ width: `${layoutStore.layoutExt.railWidth}px` }"
      data-testid="admin-dual-rail"
    >
      <t-button
        v-if="headerScope === 'content-only'"
        variant="text"
        shape="square"
        aria-label="首页"
        class="w-8 h-8 mb-2"
        @click="router.push({ name: DEFAULT_HOME_ROUTE_NAME })"
      >
        <img :src="logoIcon" alt="" class="w-6 h-6" />
      </t-button>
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
      :data-side-mode="layoutStore.resolvedSideMode"
    >
      <t-menu
        :theme="layoutStore.resolvedSideMode"
        :collapsed="layoutStore.resolvedSidebarCompact"
        :value="activeLeafKey"
        :expanded="expandedKeys"
        :expand-mutex="layoutStore.menuAutoCollapsed"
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
            <img
              :src="
                layoutStore.resolvedSidebarCompact
                  ? logoIcon
                  : layoutStore.resolvedSideMode === 'dark'
                    ? logoDark
                    : logoLight
              "
              :class="layoutStore.resolvedSidebarCompact ? 'w-6 h-6' : 'w-[164px] h-6'"
              alt="TDesign Starter"
            />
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
          <div class="flex items-center justify-between w-full px-1 text-xs">
            <t-button
              variant="text"
              shape="square"
              aria-label="折叠或展开侧栏"
              data-testid="sider-collapse-btn"
              @click="layoutStore.toggleSidebarCompact()"
            >
              <template #icon>
                <component :is="layoutStore.resolvedSidebarCompact ? MenuUnfoldIcon : MenuFoldIcon" />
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
import logoDark from '../../assets/imgs/starter-logo-dark.svg';
import logoLight from '../../assets/imgs/starter-logo-light.svg';
import logoIcon from '../../assets/imgs/starter-t-logo.svg';
import { AppIcon, DashboardIcon, ExtensionIcon, MenuFoldIcon, MenuUnfoldIcon } from 'tdesign-icons-vue-next';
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

<style scoped lang="less">
/* Independent sidebar neutral domain, shared by the native menu and NDS dual rail.
 * Variables are TDesign semantic tokens, no component-internal selectors. */
.admin-sider-theme[data-sidebar-theme='light'] {
  --td-bg-color-container: #fff;
  --td-bg-color-container-hover: #f3f3f3;
  --td-bg-color-secondarycontainer-hover: #eee;
  --td-component-stroke: #e7e7e7;
  --td-component-border: #ddd;
  --td-text-color-primary: rgba(0, 0, 0, 0.9);
  --td-text-color-secondary: rgba(0, 0, 0, 0.6);
  --td-text-color-placeholder: rgba(0, 0, 0, 0.4);
}
.admin-sider-theme[data-sidebar-theme='dark'] {
  --td-bg-color-container: #242424;
  --td-bg-color-container-hover: #393939;
  --td-bg-color-secondarycontainer-hover: #393939;
  --td-component-stroke: #4b4b4b;
  --td-component-border: #5e5e5e;
  --td-text-color-primary: rgba(255, 255, 255, 0.9);
  --td-text-color-secondary: rgba(255, 255, 255, 0.55);
  --td-text-color-placeholder: rgba(255, 255, 255, 0.35);
  --td-text-color-anti: #fff;
}
</style>
