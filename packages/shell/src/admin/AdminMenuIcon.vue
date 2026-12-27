<template>
  <span
    v-if="src"
    class="t-icon nds-menu-asset"
    :style="{ '--nds-menu-asset-mask': 'url(' + JSON.stringify(src) + ')' }"
    :data-admin-menu-icon="menuKey"
    :data-menu-asset-id="assetId"
    aria-hidden="true"
  />
  <component v-else :is="icon" size="var(--nds-admin-chrome-icon-size)" :data-admin-menu-icon="menuKey" aria-hidden="true" />
</template>

<script setup lang="ts">
import {
  AppIcon,
  DashboardIcon,
  ExtensionIcon,
  ChartIcon,
  DataIcon,
  FileIcon,
  FolderIcon,
  LayersIcon,
  LocationIcon,
  MapIcon,
  ServerIcon,
  SettingIcon,
  SwapIcon,
  TaskIcon,
  ToolsIcon,
  UserIcon,
  WorkIcon
} from 'tdesign-icons-vue-next';
import { computed } from 'vue';
import { useAdminImageAsset } from './image-asset';

const props = defineProps<{ menuKey: string; iconName?: string }>();

// Local, tree-shakeable semantic icons; no CDN sprites or arbitrary plugin URLs.
const menuIcons = {
  app: AppIcon,
  dashboard: DashboardIcon,
  extension: ExtensionIcon,
  chart: ChartIcon,
  data: DataIcon,
  file: FileIcon,
  folder: FolderIcon,
  layers: LayersIcon,
  location: LocationIcon,
  map: MapIcon,
  server: ServerIcon,
  setting: SettingIcon,
  swap: SwapIcon,
  task: TaskIcon,
  tools: ToolsIcon,
  user: UserIcon,
  work: WorkIcon
};

// Shared by horizontal and vertical TDesign menu slots; no icon semantics in the pure menu slicer.
const fallbackName = computed<keyof typeof menuIcons>(() => {
  if (props.iconName && Object.hasOwn(menuIcons, props.iconName)) return props.iconName as keyof typeof menuIcons;
  if (props.menuKey.includes('dashboard')) return 'dashboard';
  if (props.menuKey.includes('plugin')) return 'extension';
  return 'app';
});
const icon = computed(() => menuIcons[fallbackName.value]);
const assetId = computed(() => {
  if (!props.iconName) return 'menu.' + fallbackName.value;
  // Malformed names (including arbitrary URLs) cannot resolve any remote asset.
  return /^[a-z0-9][a-z0-9.-]{0,62}$/.test(props.iconName) ? 'menu.' + props.iconName : '';
});
const { src } = useAdminImageAsset(assetId, '');
</script>

<style scoped>
/* Validated image silhouettes inherit the menu's selected/disabled/theme color. */
.nds-menu-asset {
  display: inline-block;
  flex: none;
  width: var(--nds-admin-chrome-icon-size);
  height: var(--nds-admin-chrome-icon-size);
  background-color: currentColor;
  -webkit-mask: var(--nds-menu-asset-mask) center / contain no-repeat;
  mask: var(--nds-menu-asset-mask) center / contain no-repeat;
}
</style>
