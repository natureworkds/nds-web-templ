<template>
  <div
    class="min-h-screen flex bg-[var(--td-bg-color-page)]"
    :class="cap.headerScope === 'full-width' ? 'flex-col' : 'flex-row'"
    data-shell="admin"
    :data-layout-mode="layoutStore.layout"
    data-testid="admin-shell"
  >
    <!-- Full-width Header (top / mix / mix-horizontal) -->
    <header
      v-if="cap.headerScope === 'full-width'"
      class="h-[var(--nds-header-height)] px-4 bg-[var(--td-bg-color-container)] border-b border-[var(--nds-panel-border)] flex items-center justify-between gap-4 shrink-0"
      data-testid="admin-header-full"
    >
      <div class="flex items-center gap-3 min-w-0">
        <span class="font-semibold text-base shrink-0" data-testid="host-brand">NDS 3.0</span>
        <nav v-if="sliced.topItems.length" class="flex items-center gap-1" data-testid="admin-top-nav">
          <t-button
            v-for="item in sliced.topItems"
            :key="item.key"
            size="small"
            :theme="sliced.activeRootKey === item.key ? 'primary' : 'default'"
            :variant="sliced.activeRootKey === item.key ? 'base' : 'text'"
            @click="navigateTo(item.path)"
          >
            {{ item.label }}
          </t-button>
        </nav>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <t-select
          :value="layoutStore.layout"
          size="small"
          class="w-32"
          data-testid="layout-mode-select"
          @change="(val: unknown) => layoutStore.setLayout(val as AdminLayoutMode)"
        >
          <t-option v-for="opt in ADMIN_LAYOUT_LIST" :key="opt.mode" :value="opt.mode" :label="opt.label" />
        </t-select>
        <t-button size="small" variant="outline" data-testid="goto-screen-btn" @click="router.push('/screen/command')">
          大屏壳
        </t-button>
        <t-button size="small" variant="text" data-testid="toggle-theme-btn" @click="toggleTheme">
          {{ layoutStore.themeMode === 'dark' ? '亮色' : '暗色' }}
        </t-button>
        <t-button size="small" theme="primary" data-testid="open-copilot-btn" @click="openAiAssistant()">
          AI 助手
        </t-button>
      </div>
    </header>

    <div class="flex flex-1 min-h-0 min-w-0">
      <!-- Dual-column narrow rail (semantic list + t-tooltip, pure token styling) -->
      <nav
        v-if="cap.sideNav === 'dual-rail'"
        class="bg-[var(--td-bg-color-container)] border-r border-[var(--nds-panel-border)] py-3 px-2 flex flex-col items-center gap-2 shrink-0"
        :style="{ width: `${layoutStore.layoutExt.railWidth}px` }"
        data-testid="admin-dual-rail"
      >
        <t-tooltip v-for="item in sliced.railItems" :key="item.key" :content="item.label" placement="right">
          <button
            type="button"
            class="w-full py-2 px-1 rounded text-xs border-0 cursor-pointer transition-colors"
            :class="
              sliced.activeRootKey === item.key
                ? 'bg-[var(--td-brand-color-light)] text-[var(--td-brand-color)] font-semibold'
                : 'bg-transparent text-[var(--td-text-color-secondary)] hover:bg-[var(--td-bg-color-container-hover)]'
            "
            @click="navigateTo(item.path)"
          >
            {{ layoutStore.layoutExt.showRailTitle ? item.shortLabel : item.label.slice(0, 1) }}
          </button>
        </t-tooltip>
      </nav>

      <!-- Single or secondary Sider -->
      <aside
        v-if="sliced.showSubSider"
        class="bg-[var(--td-bg-color-container)] border-r border-[var(--nds-panel-border)] p-3 flex flex-col gap-1 shrink-0"
        :style="{ width: `${layoutStore.layoutExt.subSiderWidth}px` }"
        data-testid="admin-sider"
      >
        <div v-if="cap.headerScope === 'content-only'" class="font-semibold text-base px-2 pb-3 mb-2 border-b border-[var(--nds-panel-border)]" data-testid="host-brand">
          NDS Web Templ 3.0
        </div>
        <template v-for="item in sliced.sideItems" :key="item.key">
          <div v-if="item.children?.length" class="flex flex-col gap-1 mb-2">
            <div class="text-xs px-2 py-1 text-[var(--td-text-color-secondary)] font-medium">{{ item.label }}</div>
            <t-button
              v-for="child in item.children"
              :key="child.key"
              block
              size="small"
              :theme="sliced.activeLeafKey === child.key ? 'primary' : 'default'"
              :variant="sliced.activeLeafKey === child.key ? 'base' : 'text'"
              class="justify-start"
              @click="navigateTo(child.path)"
            >
              {{ child.label }}
            </t-button>
          </div>
          <t-button
            v-else
            block
            size="small"
            :theme="sliced.activeLeafKey === item.key ? 'primary' : 'default'"
            :variant="sliced.activeLeafKey === item.key ? 'base' : 'text'"
            class="justify-start"
            @click="navigateTo(item.path)"
          >
            {{ item.label }}
          </t-button>
        </template>
      </aside>

      <!-- Right content column -->
      <div class="flex-1 flex flex-col min-w-0 min-h-0">
        <!-- Content-only Header (side / dual-column / mix-vertical) -->
        <header
          v-if="cap.headerScope === 'content-only'"
          class="h-[var(--nds-header-height)] px-4 bg-[var(--td-bg-color-container)] border-b border-[var(--nds-panel-border)] flex items-center justify-between gap-3 shrink-0"
          data-testid="admin-header-content"
        >
          <div class="flex items-center gap-2 min-w-0">
            <nav v-if="sliced.topItems.length" class="flex items-center gap-1" data-testid="admin-top-nav">
              <t-button
                v-for="item in sliced.topItems"
                :key="item.key"
                size="small"
                :theme="sliced.activeRootKey === item.key ? 'primary' : 'default'"
                :variant="sliced.activeRootKey === item.key ? 'base' : 'text'"
                @click="navigateTo(item.path)"
              >
                {{ item.label }}
              </t-button>
            </nav>
            <span v-else class="text-sm text-[var(--td-text-color-secondary)]" data-testid="admin-breadcrumb">
              {{ route.meta.title || '工作台' }}
            </span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <t-select
              :value="layoutStore.layout"
              size="small"
              class="w-32"
              data-testid="layout-mode-select"
              @change="(val: unknown) => layoutStore.setLayout(val as AdminLayoutMode)"
            >
              <t-option v-for="opt in ADMIN_LAYOUT_LIST" :key="opt.mode" :value="opt.mode" :label="opt.label" />
            </t-select>
            <t-button size="small" variant="outline" data-testid="goto-screen-btn" @click="router.push('/screen/command')">
              大屏壳
            </t-button>
            <t-button size="small" variant="text" data-testid="toggle-theme-btn" @click="toggleTheme">
              {{ layoutStore.themeMode === 'dark' ? '亮色' : '暗色' }}
            </t-button>
            <t-button size="small" theme="primary" data-testid="open-copilot-btn" @click="openAiAssistant()">
              AI 助手
            </t-button>
          </div>
        </header>

        <!-- Multi-tab bar -->
        <div
          class="px-4 py-1.5 bg-[var(--td-bg-color-container)] border-b border-[var(--nds-panel-border)] flex items-center gap-1.5 overflow-x-auto"
          data-testid="admin-tab-bar"
        >
          <t-tag
            v-for="tab in layoutStore.openTabs"
            :key="tab.path"
            size="small"
            :theme="route.path === tab.path ? 'primary' : 'default'"
            :variant="route.path === tab.path ? 'light' : 'outline'"
            :closable="tab.path !== '/'"
            class="cursor-pointer"
            @click="router.push(tab.path)"
            @close="layoutStore.closeTab(tab.path)"
          >
            {{ tab.title }}
          </t-tag>
        </div>

        <main class="flex-1 p-5 overflow-auto">
          <slot />
        </main>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { openAiAssistant } from '../../ai/entry';
import type { PluginHost } from '../../plugins/host/plugin-host';
import { useLayoutStore } from '../../stores/layout';
import { ADMIN_LAYOUT_LIST, LAYOUT_REGISTRY, type AdminLayoutMode } from './layout-registry';
import { sliceMenuTree, type NavMenuItem } from './use-menu-slicer';

const route = useRoute();
const router = useRouter();
const layoutStore = useLayoutStore();
const host = inject<PluginHost>('nds-plugin-host');

const navTree = computed<NavMenuItem[]>(() => {
  // Touch activeMap.size so computed re-evaluates reactively when plugins mount/unload
  void host?.activeMap.size;
  const allRoutes = router
    .getRoutes()
    .filter(r => !r.meta?.hidden && r.meta?.shell !== 'screen' && r.meta?.shell !== 'blank');

  const hostChildren: NavMenuItem[] = [];
  const pluginChildren: NavMenuItem[] = [];
  const pluginPaths = new Set<string>();
  for (const inst of host?.activeMap.values() ?? []) {
    inst.routePaths.forEach(p => pluginPaths.add(p));
  }

  for (const r of allRoutes) {
    const resolvedPath = r.path.includes(':id') ? r.path.replace(':id', '42') : r.path;
    const item: NavMenuItem = {
      key: String(r.name || r.path),
      label: r.meta?.title || String(r.name || r.path),
      path: resolvedPath
    };
    if (pluginPaths.has(r.path)) pluginChildren.push(item);
    else hostChildren.push(item);
  }

  const groups: NavMenuItem[] = [
    {
      key: 'workspace',
      label: '工作台',
      shortLabel: '工作',
      children: hostChildren
    }
  ];
  if (pluginChildren.length > 0) {
    groups.push({
      key: 'plugins',
      label: '业务插件',
      shortLabel: '插件',
      children: pluginChildren
    });
  }
  return groups;
});

const cap = computed(() => LAYOUT_REGISTRY[layoutStore.layout]);
const sliced = computed(() =>
  sliceMenuTree(navTree.value, layoutStore.layout, route.path, layoutStore.layoutExt.hideSubWhenEmpty)
);

watch(
  () => route.path,
  path => {
    if (route.meta.shell !== 'screen' && route.meta.shell !== 'blank') {
      layoutStore.ensureTab(path, route.meta.title || path);
    }
  },
  { immediate: true }
);

function navigateTo(path?: string) {
  if (path) void router.push(path);
}

function toggleTheme() {
  layoutStore.setThemeMode(layoutStore.themeMode === 'dark' ? 'light' : 'dark');
}
</script>
