<template>
  <div
    class="min-h-screen flex flex-col bg-[var(--td-bg-color-page)] text-[var(--td-text-color-primary)]"
    data-shell="admin"
    :data-admin-preset="layoutStore.adminTheme.effective.presetId"
    :data-layout-mode="layoutStore.layout"
    :style="brandFontStyle"
    data-testid="admin-shell"
  >
    <!-- Full-width Header (top / mix / mix-horizontal) -->
    <AdminHeader
      v-if="layoutStore.showHeader && cap.headerScope === 'full-width'"
      header-scope="full-width"
      :top-items="sliced.topItems"
      :search-items="navTree"
      :active-root-key="sliced.activeRootKey"
      :active-leaf-key="sliced.activeLeafKey"
      :top-nav-mode="cap.topNav"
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
        :active-root-label="sliced.activeRootLabel"
        :active-leaf-key="sliced.activeLeafKey"
      />

      <!-- Right content column -->
      <div class="flex-1 flex flex-col min-w-0 min-h-0">
        <!-- Content-only Header (side / dual-column / mix-vertical) -->
        <AdminHeader
          v-if="layoutStore.showHeader && cap.headerScope === 'content-only'"
          header-scope="content-only"
          :top-items="sliced.topItems"
          :search-items="navTree"
          :active-root-key="sliced.activeRootKey"
          :active-leaf-key="sliced.activeLeafKey"
          :top-nav-mode="cap.topNav"
          :has-top-nav="cap.topNav !== 'none'"
        />

        <AdminTabs v-if="layoutStore.isUseTabsRouter" />

        <!-- Main content container with official 24px padding & optional breadcrumb/footer -->
        <main class="flex-1 px-6 pt-6 pb-0 overflow-auto flex flex-col gap-4">
          <t-breadcrumb v-if="layoutStore.showBreadcrumb" data-testid="admin-breadcrumb">
            <t-breadcrumb-item v-for="crumb in breadcrumbs" :key="crumb">
              {{ crumb }}
            </t-breadcrumb-item>
          </t-breadcrumb>

          <div class="flex-1 min-w-0">
            <slot />
          </div>

          <footer
            v-if="layoutStore.showFooter && !layoutStore.isFooterAside"
            class="py-6 text-center text-xs text-[var(--td-text-color-placeholder)]"
            data-testid="admin-footer"
          >
            Copyright © 2021-2026 NDS Web Templ. All Rights Reserved
          </footer>
        </main>
      </div>
    </div>

    <footer
      v-if="layoutStore.showFooter && layoutStore.isFooterAside"
      class="w-full py-6 text-center text-xs text-[var(--td-text-color-placeholder)]"
      data-testid="admin-footer"
    >
      Copyright © 2021-2026 NDS Web Templ. All Rights Reserved
    </footer>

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
          <SettingIcon size="var(--nds-admin-chrome-icon-size)" />
        </template>
      </t-button>
    </t-tooltip>

    <component
      :is="ThemeDock"
      v-if="ThemeDock"
      :editor-open="studioOpen"
      @open="studioOpen = !studioOpen"
      @preview="studioOpen = true"
      @preset="previewPreset"
      @settings="layoutStore.setSettingDrawerVisible(true)"
    />
    <component :is="ThemeStudio" v-if="ThemeStudio && studioOpen" @close="studioOpen = false" />
    <SettingDrawer />
  </div>
</template>

<script setup lang="ts">
import { SettingIcon } from 'tdesign-icons-vue-next';
import { computed, inject, defineAsyncComponent, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { PluginHost } from '../../plugins/host/plugin-host';
import { useLayoutStore } from '../../stores/layout';
import { presetAdminTheme, type AdminThemeProfile } from '@nds/theme-core';
import { provideThemeEditorSession } from '@nds/theme-runtime/vue';
import { provideThemeAssetScope } from '@nds/theme-runtime/assets-vue';
import { REMOTE_BRAND_FONT } from '@nds/theme-runtime/assets';
import { getRuntimeConfig } from '../../config/runtime';
import AdminHeader from './AdminHeader.vue';
import AdminSider from './AdminSider.vue';
import AdminTabs from './AdminTabs.vue';
import SettingDrawer from './SettingDrawer.vue';
import { LAYOUT_REGISTRY } from '@nds/shell/layout';
import { sliceMenuTree, type NavGroup, type NavItem, type NavLeaf } from '@nds/shell/navigation';

const route = useRoute();
const router = useRouter();
const layoutStore = useLayoutStore();
provideThemeEditorSession(layoutStore);
const { brandFontLoaded } = provideThemeAssetScope(getRuntimeConfig().assetPolicy,
  () => layoutStore.activeShell === 'admin' ? layoutStore.activeUserId : null,
  { onFailure: (id, reason) => console.warn('Theme asset fallback', id, reason) });
const brandFontStyle = computed(() => brandFontLoaded.value ? {
  '--td-font-family': '"' + REMOTE_BRAND_FONT + '", var(--nds-system-font-family)',
  fontFamily: 'var(--td-font-family)'
} : undefined);
const host = inject<PluginHost>('nds-plugin-host');

const studioOpen = ref(false);
const ThemeDock =
  import.meta.env.VITE_NDS_PRODUCT_KIND === 'screen' ? null : defineAsyncComponent(() => import('./ThemeDock.vue'));
function previewPreset(id: AdminThemeProfile['presetId']) {
  layoutStore.adminTheme.begin();
  layoutStore.adminTheme.change(presetAdminTheme(id));
  studioOpen.value = true;
}
const ThemeStudio =
  import.meta.env.VITE_NDS_PRODUCT_KIND === 'screen' ? null : defineAsyncComponent(() => import('./ThemeStudio.vue'));
watch(
  () => layoutStore.settingDrawerVisible,
  visible => {
    if (visible) studioOpen.value = false;
  }
);
watch(
  () => layoutStore.activeUserId,
  () => {
    studioOpen.value = false;
  }
);

type HostNavItem = NavLeaf | (Omit<NavGroup, 'children'> & { children: HostNavItem[] });

const navTree = computed<NavItem[]>(() => {
  void host?.activeMap.size;
  const allRoutes = router
    .getRoutes()
    .filter(r => !r.redirect && !r.meta?.hidden && r.meta?.shell !== 'screen' && r.meta?.shell !== 'blank');

  const dashboardChildren: HostNavItem[] = [];
  const workspaceChildren: HostNavItem[] = [];
  const workspaceGroups: HostNavItem[] = [];
  const pluginChildren: HostNavItem[] = [];
  const pluginPaths = new Set<string>();
  for (const inst of host?.activeMap.values() ?? []) {
    inst.routePaths.forEach(p => pluginPaths.add(p));
  }

  for (const r of allRoutes) {
    const resolvedPath = r.path.includes(':id') ? r.path.replace(':id', '42') : r.path;
    const item: NavLeaf = {
      key: String(r.name || r.path),
      label: r.meta?.title || String(r.name || r.path),
      icon: r.meta?.icon,
      target: { type: 'route', path: resolvedPath }
    };
    if (pluginPaths.has(r.path)) pluginChildren.push(item);
    else if (r.meta?.group === 'dashboard') dashboardChildren.push(item);
    else if (!r.meta.menuGroups?.length) workspaceChildren.push(item);
    else {
      let siblings = workspaceGroups;
      for (const group of r.meta.menuGroups) {
        let node = siblings.find(child => child.key === group.key);
        if (!node) {
          node = { ...group, children: [] };
          siblings.push(node);
        }
        if (!node.children) throw new Error('Conflicting navigation group key: ' + group.key);
        siblings = node.children;
      }
      siblings.push(item);
    }
  }
  // Keep direct links first for split-menu and rail navigation.
  workspaceChildren.push(...workspaceGroups);

  const groups: NavItem[] = [];
  if (dashboardChildren.length > 0) {
    groups.push({
      key: 'dashboard',
      label: '仪表盘',
      shortLabel: '仪表',
      icon: 'dashboard',
      children: dashboardChildren
    });
  }
  if (workspaceChildren.length > 0) {
    groups.push({ key: 'workspace', label: '工作台', shortLabel: '工作台', icon: 'app', children: workspaceChildren });
  }
  if (pluginChildren.length > 0) {
    groups.push({ key: 'plugins', label: '业务插件', shortLabel: '插件', icon: 'extension', children: pluginChildren });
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
  return groupTitle ? [groupTitle, ...(route.meta.menuGroups ?? []).map(group => group.label), pageTitle] : [pageTitle];
});

watch(
  () => route.fullPath,
  fullPath => {
    const path = route.path;
    if (path !== '/' && !route.meta.hidden && route.meta.shell !== 'screen' && route.meta.shell !== 'blank') {
      layoutStore.ensureTab(path, route.meta.title || path, route.name ? String(route.name) : undefined, fullPath);
    }
  },
  { immediate: true }
);
</script>
