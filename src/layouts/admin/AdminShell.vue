<template>
  <AdminShellView :state="state" :navigation="navigation" :chrome="chrome" :actions="actions" :theme-style="brandFontStyle">
    <slot />
    <template #theme-workbench>
      <component
        :is="ThemeDock" v-if="ThemeDock && settingsEnabled" :editor-open="studioOpen"
        @open="studioOpen = !studioOpen" @preview="studioOpen = true" @preset="previewPreset"
        @settings="actions.setSettingDrawerVisible(true)"
      />
      <component :is="ThemeStudio" v-if="ThemeStudio && studioOpen && settingsEnabled" @close="studioOpen = false" />
    </template>
  </AdminShellView>
</template>

<script setup lang="ts">
import { computed, inject, defineAsyncComponent, nextTick, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { PluginHost } from '@nds/platform-runtime';
import { useLayoutStore } from '../../stores/layout';
import { presetAdminTheme, type AdminThemeProfile } from '@nds/theme-core';
import { provideThemeEditorSession } from '@nds/theme-runtime/vue';
import { provideThemeAssetScope, useThemeAssetUrl } from '@nds/theme-runtime/assets-vue';
import { REMOTE_BRAND_FONT } from '@nds/theme-runtime/assets';
import { getRuntimeConfig } from '../../config/runtime';
import { menuEntries, type NavItem, type NavTarget } from '@nds/shell/navigation';
import { projectAuthorizedMenus, isTabAuthorized } from '../../router/access-navigation';
import { menuPath, type AccessCatalog } from '../../router/access-catalog';
import { AdminShell as AdminShellView, type AdminShellState, type AdminNavigationView, type AdminChrome, type AdminShellActions } from '@nds/shell/admin';
import '@nds/shell/admin.css';
import { MessagePlugin } from 'tdesign-vue-next';
import { DEFAULT_HOME_PATH } from '../../router/modules/base';
import { createHostNavigator, currentFrame, frameMenuKey, embeddedPath } from '../../router/host-navigation';
import { productKind, supportsScreen } from '../../config/product';
import { selectShell } from '../../config/shell-selection';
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
const auth=useAuthStore();
const catalog=inject<AccessCatalog>('nds-access-catalog');
if(!catalog)throw new Error('Access catalog unavailable');
const accessCatalog=catalog;
function authorizeTarget(target:NavTarget){
  if(target.type==='iframe')return !!auth.resolve({kind:'iframe',resourceId:target.resourceId});
  if(target.type==='external')return !!auth.resolve({kind:'external',linkId:target.linkId});
  return auth.routeAllowed(router.resolve(target.path));
}
const navigate = createHostNavigator(router, resources,authorizeTarget);
const activeFrame = computed(() => auth.routeAllowed(route)?currentFrame(resources,route.name,route.params.resourceId):undefined);
const studioOpen = ref(false);
const resourceUser=ref<string|null>(layoutStore.activeUserId);
watch(()=>layoutStore.activeUserId,async (user,_,onCleanup)=>{
  // Close the old editor first and revoke the resource scope immediately. Publish the
  // new account scope only after Vue has removed the obsolete consumers from the DOM.
  studioOpen.value=false;
  layoutStore.setSettingDrawerVisible(false);
  resourceUser.value=null;
  let live=true;
  onCleanup(()=>{live=false;});
  await nextTick();
  if(live)resourceUser.value=user;
},{flush:'sync'});
provideThemeEditorSession(layoutStore);
const { brandFontLoaded } = provideThemeAssetScope(getRuntimeConfig().assetPolicy,
  () => layoutStore.activeShell === 'admin' && (auth.mode==='demo'||auth.accessState.status==='ready') ? resourceUser.value : null,
  { onFailure: (id, reason) => console.warn('Theme asset fallback', id, reason) });
const brandFontStyle = computed(() => brandFontLoaded.value ? {
  '--td-font-family': '"' + REMOTE_BRAND_FONT + '", var(--nds-system-font-family)',
  fontFamily: 'var(--td-font-family)'
} : undefined);
const host = inject<PluginHost>('nds-plugin-host');

const settingsEnabled=computed(()=>auth.canCapability('ui:settings'));
watch(settingsEnabled,enabled=>{if(!enabled){studioOpen.value=false;layoutStore.adminTheme.cancel();layoutStore.setSettingDrawerVisible(false);}}, {flush:'sync'});
const ThemeDock =
  import.meta.env.VITE_NDS_PRODUCT_KIND === 'screen' ? null : defineAsyncComponent(() => import('./ThemeDock.vue'));
function previewPreset(id: AdminThemeProfile['presetId']) {
  if(!settingsEnabled.value)return;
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

const navTree=computed<NavItem[]>(()=>projectAuthorizedMenus(
  auth.accessState.snapshot?.menus??[],accessCatalog,resources,auth.resolve,page=>{
    const path=menuPath(page);
    return !!path&&selectShell(page.meta,productKind).kind==='render'&&router.hasRoute(page.routeName)&&auth.routeAllowed(router.resolve(path));
  }
));
const selectedEntry=computed(()=>menuEntries(navTree.value).find(entry=>{
  const target=entry.target;
  if(activeFrame.value)return target.type==='iframe'&&target.resourceId===activeFrame.value.id;
  return target.type==='route'&&router.resolve(target.path).name===route.name;
}));
const breadcrumbs=computed<string[]>(()=>{
  if(!auth.routeAllowed(route))return [];
  const entry=selectedEntry.value;
  if(entry)return [...entry.parents.map(p=>p.label),entry.label];
  return [activeFrame.value?.label||String(route.meta.title??'')].filter(Boolean);
});
const homeAllowed=computed(()=>auth.routeAllowed(router.resolve(DEFAULT_HOME_PATH)));
function tabAllowed(tab:{path:string;name?:string;fullPath?:string}){
  return isTabAuthorized(tab,router,auth.routeAllowed,auth.resolve);
}

// Only the host knows Router, plugins, user identity and the shared settings store.
const navigation = computed<AdminNavigationView>(() => ({
  items: navTree.value,
  current: activeFrame.value
    ? { path: embeddedPath(activeFrame.value.id), routeName: selectedEntry.value?.key??frameMenuKey(activeFrame.value.id), title: activeFrame.value.label }
    : { path: route.path, routeName: selectedEntry.value?.key??(route.name == null ? undefined : String(route.name)), title: String(route.meta.title ?? '') },
  homePath: homeAllowed.value?DEFAULT_HOME_PATH:'',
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
    settingDrawerVisible: settingsEnabled.value&&layoutStore.settingDrawerVisible,
    settingsEnabled:settingsEnabled.value,
    tabs: layoutStore.openTabs.filter(tabAllowed),
    persistenceCoordination: layoutStore.persistenceCoordination,
    persistenceError: layoutStore.persistenceError
  };
});
const info = (text: string) => { void MessagePlugin.info(text); };
const chrome = computed<AdminChrome>(() => ({
  brand: { label: 'TDesign Starter', light: logoLight, dark: logoDark, compact: logoCompact },
  useImageAsset: useThemeAssetUrl,
  versionText: 'NDS Starter v3.0',
  footerText: 'Copyright © 2021-2026 NDS Web Templ. All Rights Reserved',
  settingsHint: '配置会保存到当前应用和用户的浏览器，复制配置可用于修改项目默认值。',
  user: {
    name: auth.userId || 'Tencent',
    options: auth.mode==='demo'?[
      { content: '切换为 operator-alice', value: 'switch-alice' },
      { content: '切换为 operator-bob', value: 'switch-bob' },
      { content: '退出登录（guest）', value: 'logout' }
    ]:[
      {content:'刷新权限',value:'refresh'},
      {content:'退出登录',value:'logout'}
    ],
    select(value) {
      if (value === 'switch-alice') void auth.setSession('operator-alice', ['map:read', 'map:admin']);
      else if (value === 'switch-bob') void auth.setSession('operator-bob', ['map:read']);
      else if (value === 'logout') void auth.logout().catch(()=>info('已关闭本地会话，退出请求失败'));
      else if(value==='refresh')void auth.refresh();
    }
  },
  commands: {
    messages: { tooltip: '消息通知（演示）', count: 4, run: () => info('消息通知中心：当前 4 条未读演示消息') },
    repository: { tooltip: '代码仓库（演示）', run: () => info('代码仓库：nds-web-templ v3.0（演示入口）') },
    help: { tooltip: '帮助文档（演示）', run: () => info('帮助文档：详见仓库 README 与 docs/development/') },
    language: { tooltip: '切换语言（演示）', run: () => info('多语言切换：当前为简体中文（zh-CN）') },
    ...(supportsScreen && auth.routeAllowed(router.resolve({name:'screen-command'})) ? { screen: { tooltip: '大屏壳', run: () => { void router.push({ name: 'screen-command' }); } } } : {}),
    ...(auth.canCapability('ai:open')?{assistant:{tooltip:'AI 助手',run:openAiAssistant}}:{})
  },
  brandColors: NDS_BRAND_COLOR_PRESETS,
  recommendedThemes: OFFICIAL_RECOMMENDED_THEMES
}));
const actions: AdminShellActions = {
  setLayout: mode=>settingsEnabled.value?layoutStore.setLayout(mode):undefined,
  applyStyleConfig: (patch,options)=>settingsEnabled.value?layoutStore.applyStyleConfig(patch,options):Promise.resolve(false),
  setThemeMode: mode=>{if(settingsEnabled.value)return layoutStore.setThemeMode(mode);},
  setBrandTheme: (color,immediate)=>settingsEnabled.value?layoutStore.setBrandTheme(color,immediate):undefined,
  setSettingDrawerVisible: visible=>{if(!visible||settingsEnabled.value)layoutStore.setSettingDrawerVisible(visible);},
  toggleSidebarCompact: ()=>{if(settingsEnabled.value)layoutStore.toggleSidebarCompact();},
  closeTab: layoutStore.closeTab,
  reorderTabs: tabs => { layoutStore.openTabs = tabs; },
  exportStyleConfigJson: ()=>settingsEnabled.value?layoutStore.exportStyleConfigJson():'',
  resetStyleConfig: ()=>settingsEnabled.value?layoutStore.resetStyleConfig():Promise.resolve(false)
};

watch(
  [()=>route.fullPath,()=>auth.accessState],
  ([fullPath])=>{
    if(auth.accessState.status!=='ready'||!auth.routeAllowed(route))return;
    layoutStore.openTabs=layoutStore.openTabs.filter(tabAllowed);
    if(homeAllowed.value&&!layoutStore.openTabs.some(t=>t.path===DEFAULT_HOME_PATH)){
      layoutStore.openTabs.unshift({name:'dashboard-base',path:DEFAULT_HOME_PATH,title:'概览仪表盘'});
    }
    const frame=activeFrame.value;
    if(frame){layoutStore.ensureTab(embeddedPath(frame.id),frame.label,frameMenuKey(frame.id),fullPath);return;}
    if(route.path!=='/'&&!route.meta.hidden&&route.meta.shell!=='screen'&&route.meta.shell!=='blank')
      layoutStore.ensureTab(route.path,selectedEntry.value?.label||route.meta.title||route.path,route.name?String(route.name):undefined,fullPath);
  },{immediate:true}
);
</script>
