<template>
  <div
    class="nds-admin-sider-container admin-sider-theme"
    :data-sidebar-theme="state.resolvedSideMode"
    :class="state.isSidebarFixed ? 'nds-admin-sider-fixed' : ''"
    :style="stickyStyle"
  >
    <!-- Dual-column narrow rail (semantic list + t-tooltip) -->
    <nav
      v-if="showDualRail"
      class="admin-rail nds-admin-rail"
      :style="{ width: `${railWidth}px` }"
      aria-label="一级模块导航"
      data-testid="admin-dual-rail"
    >
      <div v-if="showSiderBrand" class="admin-rail-brand" data-testid="admin-rail-brand">
        <t-tooltip :content="ctx.chrome.brand.label + ' · 首页'" placement="right">
          <button
            type="button"
            :aria-label="ctx.chrome.brand.label + ' 首页'"
            class="admin-rail-home"
            data-testid="host-brand"
            @click="ctx.navigation.navigate({ type: 'route', path: ctx.navigation.homePath })"
          >
            <BrandMark :mode="state.resolvedSideMode" compact decorative />
          </button>
        </t-tooltip>
      </div>
      <div class="admin-rail-list">
        <t-tooltip v-for="item in railItems" :key="item.key" :content="railLabel(item)" placement="right">
          <button
            type="button"
            class="admin-rail-item nds-admin-rail-button"
            :class="
              activeRootKey === item.key
                ? 'nds-admin-rail-active font-semibold'
                : 'nds-admin-rail-inactive'
            "
            :aria-label="railLabel(item)"
            :aria-current="activeRootKey === item.key ? 'true' : undefined"
            :data-testid="`rail-item-${item.key}`"
            @click="navigateTo(item.target)"
          >
            <AdminMenuIcon :menu-key="item.key" :icon-name="item.icon" />
            <span v-if="state.showRailTitle" class="admin-rail-label">{{ item.shortLabel || item.label }}</span>
          </button>
        </t-tooltip>
      </div>
    </nav>

    <!-- Official TDesign t-menu Sider -->
    <aside
      v-if="showSubSider"
      class="nds-admin-sider"
      data-testid="admin-sider"
      :data-side-mode="state.resolvedSideMode"
    >
      <t-menu
        :theme="state.resolvedSideMode"
        :collapsed="state.resolvedSidebarCompact"
        :value="activeLeafKey"
        :expanded="expandedKeys"
        :expand-mutex="state.menuAutoCollapsed"
        :width="[state.layoutExt.subSiderWidth, 'var(--nds-collapsed-width)']"
        @expand="(val: Array<string | number>) => (expandedKeys = val.map(String))"
        @change="onMenuSelect"
      >
        <template v-if="showSiderBrand" #logo>
          <div
            v-if="showDualRail"
            class="admin-module-heading"
            :class="{ 'admin-module-heading-compact': state.resolvedSidebarCompact }"
            :style="state.resolvedSidebarCompact ? { marginInline: 'var(--td-comp-margin-xs)' } : undefined"
            data-testid="admin-module-heading"
          >
            <t-tooltip :content="activeRootLabel" placement="right">
              <span class="admin-module-title" :aria-label="activeRootLabel">
                {{ state.resolvedSidebarCompact ? activeRootShortLabel : activeRootLabel }}
              </span>
            </t-tooltip>
          </div>
          <div
            v-else
            class="nds-admin-sider-brand"
            data-testid="host-brand"
            @click="ctx.navigation.navigate({ type: 'route', path: ctx.navigation.homePath })"
          >
            <BrandMark :mode="state.resolvedSideMode" :compact="state.resolvedSidebarCompact" />
          </div>
        </template>

        <AdminMenuItems :items="sideItems" />

        <template #operations>
          <div class="nds-admin-sider-operations">
            <t-button
              variant="text"
              shape="square"
              aria-label="折叠或展开侧栏"
              class="nds-admin-collapse-button"
              v-if="state.settingsEnabled!==false" data-testid="sider-collapse-btn"
              @click="ctx.actions.toggleSidebarCompact()"
            >
              <template #icon>
                <component
                  :is="state.resolvedSidebarCompact ? MenuUnfoldIcon : MenuFoldIcon"
                  size="var(--nds-admin-chrome-icon-size)"
                />
              </template>
            </t-button>
            <span v-if="!state.resolvedSidebarCompact">{{ ctx.chrome.versionText }}</span>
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
import { menuEntries, type NavTarget, type NavViewItem } from '@nds/shell/navigation';
import { useAdminShell } from './context';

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

const ctx = useAdminShell();
const state = computed(() => ctx.state);
const showSiderBrand = computed(() => props.headerScope === 'content-only' || !state.value.showHeader);
const railWidth = computed(() =>
  state.value.showRailTitle ? Math.max(88, state.value.layoutExt.railWidth) : state.value.layoutExt.railWidth
);
const activeRootShortLabel = computed(
  () => props.railItems.find(item => item.key === props.activeRootKey)?.shortLabel || props.activeRootLabel
);

const { y: scrollY } = useWindowScroll();
const stickyStyle = computed(() => {
  if (!state.value.isSidebarFixed) return undefined;
  const hasHeader = props.headerScope === 'full-width' && state.value.showHeader;
  const fixed = hasHeader && state.value.isHeaderFixed;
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
  () => [props.activeLeafKey, state.value.menuAutoCollapsed, entries.value] as const,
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

function railLabel(item: NavViewItem) {
  return item.target?.type === 'external'
    ? item.label + (item.target.open === 'new-tab' ? '（新窗口）' : '（外部链接）')
    : item.label;
}
function navigateTo(target?: NavTarget) {
  if (target) void ctx.navigation.navigate(target);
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
