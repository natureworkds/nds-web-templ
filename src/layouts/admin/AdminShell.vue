<template>
  <AdminShellView :state="state" :navigation="navigation" :chrome="chrome" :actions="actions" :theme-style="brandFontStyle">
    <slot />
    <template #theme-workbench>
      <component
        :is="ThemeDock" v-if="ThemeDock" :editor-open="studioOpen"
        @open="studioOpen = !studioOpen" @preview="studioOpen = true" @preset="previewPreset"
        @settings="layoutStore.setSettingDrawerVisible(true)"
      />
      <component :is="ThemeStudio" v-if="ThemeStudio && studioOpen" @close="studioOpen = false" />
    </template>
  </AdminShellView>
</template>

<script setup lang="ts">
import { computed, inject, defineAsyncComponent, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { PluginHost } from '../../plugins/host/plugin-host';
import { useLayoutStore } from '../../stores/layout';
import { presetAdminTheme, type AdminThemeProfile } from '@nds/theme-core';
import { provideThemeEditorSession } from '@nds/theme-runtime/vue';
import { provideThemeAssetScope, useThemeAssetUrl } from '@nds/theme-runtime/assets-vue';
import { REMOTE_BRAND_FONT } from '@nds/theme-runtime/assets';
import { getRuntimeConfig } from '../../config/runtime';
import type { NavGroup, NavItem, NavLeaf } from '@nds/shell/navigation';
import { AdminShell as AdminShellView, type AdminShellState, type AdminNavigationView, type AdminChrome, type AdminShellActions } from '@nds/shell/admin';
import '@nds/shell/admin.css';
import { MessagePlugin } from 'tdesign-vue-next';
import { DEFAULT_HOME_PATH } from '../../router/modules/base';
import { EMBEDDED_PATH_PREFIX } from '../../router/modules/paths';
import { createHostNavigator, resourceMenuItems, currentFrame, frameMenuKey, embeddedPath } from '../../router/host-navigation';
import { supportsScreen } from '../../config/product';
import { useAuthStore } from '../../stores/auth';
import { openAiAssistant } from '../../ai/entry';
import { NDS_BRAND_COLOR_PRESETS, OFFICIAL_RECOMMENDED_THEMES } from '../../config/style';
import logoLight from '../../assets/imgs/starter-logo-light.svg';
import logoDark from '../../assets/imgs/starter-logo-dark.svg';
import logoCompact from '../../assets/imgs/starter-t-logo.svg';

const route = useRoute();
const router = useRouter();
const layoutStore = useLayoutStore();
const resources = getRuntimeConfig().navigationResources;
const navigate = createHostNavigator(router, resources);
const activeFrame = computed(() => currentFrame(resources, route.name, route.params.resourceId));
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
  groups.push(...resourceMenuItems(resources));
  return groups;
});

const breadcrumbs = computed<string[]>(() => {
  if (activeFrame.value) return ['外部系统', activeFrame.value.label];
  const groupTitle = typeof route.meta.groupTitle === 'string' ? route.meta.groupTitle : '';
  const pageTitle = typeof route.meta.title === 'string' ? route.meta.title : String(route.name || route.path);
  return groupTitle ? [groupTitle, ...(route.meta.menuGroups ?? []).map(group => group.label), pageTitle] : [pageTitle];
});

// Only the host knows Router, plugins, user identity and the shared settings store.
const navigation = computed<AdminNavigationView>(() => ({
  items: navTree.value,
  current: activeFrame.value
    ? { path: embeddedPath(activeFrame.value.id), routeName: frameMenuKey(activeFrame.value.id), title: activeFrame.value.label }
    : { path: route.path, routeName: route.name == null ? undefined : String(route.name), title: String(route.meta.title ?? '') },
  homePath: DEFAULT_HOME_PATH,
  breadcrumbs: breadcrumbs.value,
  navigate
}));
const state = computed<AdminShellState>(() => {
  void host?.activeMap.size;
  return {
    ...layoutStore.snapshotStyleConfig(),
    presetId: layoutStore.adminTheme.effective.presetId,
    resolvedMode: layoutStore.resolvedMode,
    resolvedSideMode: layoutStore.resolvedSideMode,
    resolvedSidebarCompact: layoutStore.resolvedSidebarCompact,
    layoutExt: layoutStore.layoutExt,
    settingDrawerVisible: layoutStore.settingDrawerVisible,
    tabs: layoutStore.openTabs.filter(tab => {
      if (tab.path.startsWith(EMBEDDED_PATH_PREFIX + '/')) {
        const id = tab.path.slice(EMBEDDED_PATH_PREFIX.length + 1);
        return !!resources.frames[id] && tab.name === frameMenuKey(id);
      }
      return tab.path === DEFAULT_HOME_PATH || (tab.name && router.hasRoute(tab.name));
    }),
    persistenceCoordination: layoutStore.persistenceCoordination,
    persistenceError: layoutStore.persistenceError
  };
});
const auth = useAuthStore();
const info = (text: string) => { void MessagePlugin.info(text); };
const chrome = computed<AdminChrome>(() => ({
  brand: { label: 'TDesign Starter', light: logoLight, dark: logoDark, compact: logoCompact },
  useImageAsset: useThemeAssetUrl,
  versionText: 'NDS Starter v3.0',
  footerText: 'Copyright © 2021-2026 NDS Web Templ. All Rights Reserved',
  settingsHint: '配置会保存到当前应用和用户的浏览器，复制配置可用于修改项目默认值。',
  user: {
    name: auth.userId || 'Tencent',
    options: [
      { content: '切换为 operator-alice', value: 'switch-alice' },
      { content: '切换为 operator-bob', value: 'switch-bob' },
      { content: '退出登录（guest）', value: 'logout' }
    ],
    select(value) {
      if (value === 'switch-alice') auth.setSession('operator-alice', ['map:read', 'map:admin']);
      else if (value === 'switch-bob') auth.setSession('operator-bob', ['map:read']);
      else if (value === 'logout') auth.setSession('', []);
    }
  },
  commands: {
    messages: { tooltip: '消息通知（演示）', count: 4, run: () => info('消息通知中心：当前 4 条未读演示消息') },
    repository: { tooltip: '代码仓库（演示）', run: () => info('代码仓库：nds-web-templ v3.0（演示入口）') },
    help: { tooltip: '帮助文档（演示）', run: () => info('帮助文档：详见仓库 README 与 docs/development/') },
    language: { tooltip: '切换语言（演示）', run: () => info('多语言切换：当前为简体中文（zh-CN）') },
    ...(supportsScreen ? { screen: { tooltip: '大屏壳', run: () => { void router.push({ name: 'screen-command' }); } } } : {}),
    assistant: { tooltip: 'AI 助手', run: openAiAssistant }
  },
  brandColors: NDS_BRAND_COLOR_PRESETS,
  recommendedThemes: OFFICIAL_RECOMMENDED_THEMES
}));
const actions: AdminShellActions = {
  setLayout: layoutStore.setLayout,
  applyStyleConfig: layoutStore.applyStyleConfig,
  setThemeMode: layoutStore.setThemeMode,
  setBrandTheme: layoutStore.setBrandTheme,
  setSettingDrawerVisible: layoutStore.setSettingDrawerVisible,
  toggleSidebarCompact: layoutStore.toggleSidebarCompact,
  closeTab: layoutStore.closeTab,
  reorderTabs: tabs => { layoutStore.openTabs = tabs; },
  exportStyleConfigJson: layoutStore.exportStyleConfigJson,
  resetStyleConfig: layoutStore.resetStyleConfig
};

watch(
  () => route.fullPath,
  fullPath => {
    const frame = activeFrame.value;
    if (frame) {
      layoutStore.ensureTab(embeddedPath(frame.id), frame.label, frameMenuKey(frame.id), fullPath);
      return;
    }
    const path = route.path;
    if (path !== '/' && !route.meta.hidden && route.meta.shell !== 'screen' && route.meta.shell !== 'blank') {
      layoutStore.ensureTab(path, route.meta.title || path, route.name ? String(route.name) : undefined, fullPath);
    }
  },
  { immediate: true }
);
</script>
