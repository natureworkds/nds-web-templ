import { computed, getCurrentScope, onScopeDispose, reactive, ref, watch, type Ref } from 'vue';
import { LAYOUT_REGISTRY, type AdminLayoutMode, type LayoutSettings } from './layout.js';

export interface LayoutExtConfig {
  railWidth: number;
  subSiderWidth: number;
  showRailTitle: boolean;
  hideSubWhenEmpty: boolean;
}
export interface OpenTabItem {
  name?: string;
  path: string;
  fullPath?: string;
  title: string;
}

/** The host keeps the single durable settings record and applies field patches. */
export interface LayoutSettingsAdapter {
  readonly isSidebarCompact: Readonly<Ref<boolean>>;
  readonly showRailTitle: Readonly<Ref<boolean>>;
  apply(patch: Partial<LayoutSettings>): Promise<boolean>;
}
export interface LayoutControllerOptions {
  readonly narrowViewport: Readonly<Ref<boolean>>;
  readonly home: OpenTabItem;
}

/** Owns runtime-only layout state, never creates another Store or persistence record. */
export function createLayoutController(settings: LayoutSettingsAdapter, options: LayoutControllerOptions) {
  const { narrowViewport } = options;
  const homePath = options.home.path;
  const narrowOverride = ref<boolean | null>(null);
  const stopViewport = watch(narrowViewport, () => (narrowOverride.value = null));
  const resolvedSidebarCompact = computed(() =>
    narrowViewport.value ? (narrowOverride.value ?? true) : settings.isSidebarCompact.value
  );
  const settingDrawerVisible = ref(false);
  const openTabs = ref<OpenTabItem[]>([{ ...options.home }]);
  let disposed = false;

  const layoutExt = reactive<LayoutExtConfig>({
    railWidth: 68,
    subSiderWidth: 232,
    // Compatibility accessor delegates to the same host durable field.
    get showRailTitle() { return settings.showRailTitle.value; },
    set showRailTitle(value) { if (!disposed) void settings.apply({ showRailTitle: value }); },
    hideSubWhenEmpty: true
  });

  function setLayout(layout: AdminLayoutMode) {
    if (disposed || !Object.hasOwn(LAYOUT_REGISTRY, layout)) return;
    return settings.apply({ layout });
  }
  function toggleSidebarCompact() {
    if (disposed) return;
    if (narrowViewport.value) narrowOverride.value = !resolvedSidebarCompact.value;
    else void settings.apply({ isSidebarCompact: !settings.isSidebarCompact.value });
  }
  // Called by the host when its single record is assigned, not persisted here.
  function onCompactAssigned(value: boolean, preserveNarrowOverride = false) {
    if (!disposed && !preserveNarrowOverride) narrowOverride.value = narrowViewport.value ? value : null;
  }
  function resetNarrowOverride() { narrowOverride.value = null; }
  function setSettingDrawerVisible(visible: boolean) {
    if (!disposed) settingDrawerVisible.value = visible;
  }
  function ensureTab(path: string, title: string, name?: string, fullPath = path) {
    if (disposed) return;
    const existing = openTabs.value.find(tab => tab.path === path);
    if (existing) Object.assign(existing, { name, title, fullPath });
    else openTabs.value.push({ name, path, title, fullPath });
  }
  function closeTab(path: string) {
    if (!disposed && path !== homePath) openTabs.value = openTabs.value.filter(tab => tab.path !== path);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    stopViewport();
    settingDrawerVisible.value = false;
    resetNarrowOverride();
  }
  if (getCurrentScope()) onScopeDispose(dispose);

  return {
    resolvedSidebarCompact, settingDrawerVisible, openTabs, layoutExt,
    setLayout, toggleSidebarCompact, onCompactAssigned, resetNarrowOverride,
    setSettingDrawerVisible, ensureTab, closeTab, dispose
  };
}
