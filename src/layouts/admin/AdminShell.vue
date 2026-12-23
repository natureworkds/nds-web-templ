<template>
  <div
    class="min-h-screen flex bg-[var(--td-bg-color-page)] text-[var(--td-text-color-primary)]"
    :class="cap.headerScope === 'full-width' ? 'flex-col' : 'flex-row'"
    data-shell="admin"
    :data-layout-mode="layoutStore.layout"
    data-testid="admin-shell"
  >
    <!-- Full-width Header (top / mix / mix-horizontal) -->
    <AdminHeader
      v-if="layoutStore.showHeader && cap.headerScope === 'full-width'"
      header-scope="full-width"
      :top-items="sliced.topItems"
      :active-root-key="sliced.activeRootKey"
      :active-leaf-key="sliced.activeLeafKey"
      :top-nav-mode="cap.topNav"
      :show-collapse-btn="cap.sideNav === 'single'"
      :has-top-nav="cap.topNav !== 'none'"
    />

    <div class="flex flex-1 min-h-0 min-w-0">
      <!-- Official Sider & optional Dual Rail -->
      <AdminSider
        :header-scope="cap.headerScope"
        :show-dual-rail="cap.sideNav === 'dual-rail'"
        :show-sub-sider="sliced.showSubSider"
        :rail-items="sliced.railItems"
        :side-items="sliced.sideItems"
        :active-root-key="sliced.activeRootKey"
        :active-leaf-key="sliced.activeLeafKey"
      />

      <!-- Right content column -->
      <div class="flex-1 flex flex-col min-w-0 min-h-0">
        <!-- Content-only Header (side / dual-column / mix-vertical) -->
        <AdminHeader
          v-if="layoutStore.showHeader && cap.headerScope === 'content-only'"
          header-scope="content-only"
          :top-items="sliced.topItems"
          :active-root-key="sliced.activeRootKey"
          :active-leaf-key="sliced.activeLeafKey"
          :top-nav-mode="cap.topNav"
          :show-collapse-btn="cap.sideNav === 'single'"
          :has-top-nav="cap.topNav !== 'none'"
        />

        <!-- Official Card Multi-Tab Bar -->
        <div
          v-if="layoutStore.isUseTabsRouter"
          class="bg-[var(--td-bg-color-container)] border-b border-[var(--td-component-stroke)] px-4 pt-1 shrink-0"
          data-testid="admin-tab-bar"
        >
          <t-tabs
            theme="card"
            :value="route.path"
            @change="(val: string | number) => router.push(String(val))"
            @remove="({ value }: { value: string | number }) => handleCloseTab(String(value))"
          >
            <t-tab-panel
              v-for="tab in layoutStore.openTabs"
              :key="tab.path"
              :value="tab.path"
              :label="tab.title"
              :removable="tab.path !== DEFAULT_HOME_PATH"
            />
          </t-tabs>
        </div>

        <!-- Main content container with official 24px padding & optional breadcrumb/footer -->
        <main class="flex-1 p-6 overflow-auto flex flex-col gap-4">
          <t-breadcrumb v-if="layoutStore.showBreadcrumb" data-testid="admin-breadcrumb">
            <t-breadcrumb-item v-for="crumb in breadcrumbs" :key="crumb">
              {{ crumb }}
            </t-breadcrumb-item>
          </t-breadcrumb>

          <div class="flex-1 min-w-0">
            <slot />
          </div>

          <footer
            v-if="layoutStore.showFooter"
            class="pt-4 text-center text-xs text-[var(--td-text-color-placeholder)]"
            data-testid="admin-footer"
          >
            Copyright © 2021-2026 NDS Web Templ. All Rights Reserved
          </footer>
        </main>
      </div>
    </div>

    <!-- Floating Settings trigger when header is hidden -->
    <t-tooltip v-if="!layoutStore.showHeader" content="打开页面配置" placement="left">
      <t-button
        theme="primary"
        shape="square"
        class="fixed right-4 bottom-20 z-40 w-10 h-10 shadow-lg"
        aria-label="打开页面配置"
        data-testid="floating-settings-btn"
        @click="layoutStore.setSettingDrawerVisible(true)"
      >
        <template #icon>
          <SettingIcon />
        </template>
      </t-button>
    </t-tooltip>

    <SettingDrawer />
  </div>
</template>

<script setup lang="ts">
import { SettingIcon } from 'tdesign-icons-vue-next';
import { computed, inject, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { PluginHost } from '../../plugins/host/plugin-host';
import { DEFAULT_HOME_PATH, DEFAULT_HOME_ROUTE_NAME } from '../../router/modules/base';
import { useLayoutStore } from '../../stores/layout';
import AdminHeader from './AdminHeader.vue';
import AdminSider from './AdminSider.vue';
import SettingDrawer from './SettingDrawer.vue';
import { LAYOUT_REGISTRY } from './layout-registry';
import { sliceMenuTree, type NavMenuItem } from './use-menu-slicer';

const route = useRoute();
const router = useRouter();
const layoutStore = useLayoutStore();
const host = inject<PluginHost>('nds-plugin-host');

onMounted(() => {
  document.documentElement.setAttribute('data-active-shell', 'admin');
});

const navTree = computed<NavMenuItem[]>(() => {
  void host?.activeMap.size;
  const allRoutes = router
    .getRoutes()
    .filter(r => !r.redirect && !r.meta?.hidden && r.meta?.shell !== 'screen' && r.meta?.shell !== 'blank');

  const dashboardChildren: NavMenuItem[] = [];
  const workspaceChildren: NavMenuItem[] = [];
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
    else if (r.meta?.group === 'dashboard') dashboardChildren.push(item);
    else workspaceChildren.push(item);
  }

  const groups: NavMenuItem[] = [];
  if (dashboardChildren.length > 0) {
    groups.push({ key: 'dashboard', label: '仪表盘', shortLabel: '仪表', children: dashboardChildren });
  }
  if (workspaceChildren.length > 0) {
    groups.push({ key: 'workspace', label: '工作台', shortLabel: '工作', children: workspaceChildren });
  }
  if (pluginChildren.length > 0) {
    groups.push({ key: 'plugins', label: '业务插件', shortLabel: '插件', children: pluginChildren });
  }
  return groups;
});

// Keep the stored layout and split preference intact while the header is hidden.
const navigationMode = computed(() => {
  const mode = layoutStore.layout;
  const { sideNav, menuSplit } = LAYOUT_REGISTRY[mode];
  if (!layoutStore.showHeader && (sideNav === 'none' || menuSplit === 'top-to-side')) return 'side';
  return mode;
});
const cap = computed(() => LAYOUT_REGISTRY[navigationMode.value]);
const sliced = computed(() =>
  sliceMenuTree(
    navTree.value,
    navigationMode.value,
    route.path,
    layoutStore.layoutExt.hideSubWhenEmpty,
    layoutStore.splitMenu,
    route.name == null ? undefined : String(route.name)
  )
);

const breadcrumbs = computed<string[]>(() => {
  const groupTitle = typeof route.meta.groupTitle === 'string' ? route.meta.groupTitle : '';
  const pageTitle = typeof route.meta.title === 'string' ? route.meta.title : String(route.name || route.path);
  return groupTitle ? [groupTitle, pageTitle] : [pageTitle];
});

watch(
  () => route.path,
  path => {
    if (
      path !== '/' &&
      !route.meta.hidden &&
      route.meta.shell !== 'screen' &&
      route.meta.shell !== 'blank'
    ) {
      layoutStore.ensureTab(path, route.meta.title || path, route.name ? String(route.name) : undefined);
    }
  },
  { immediate: true }
);

function handleCloseTab(path: string) {
  layoutStore.closeTab(path);
  if (route.path === path) {
    void router.push({ name: DEFAULT_HOME_ROUTE_NAME });
  }
}
</script>
