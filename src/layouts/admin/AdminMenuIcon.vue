<template>
  <component :is="icon" size="var(--nds-admin-chrome-icon-size)" :data-admin-menu-icon="menuKey" aria-hidden="true" />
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
const icon = computed(() => {
  if (props.iconName && Object.hasOwn(menuIcons, props.iconName))
    return menuIcons[props.iconName as keyof typeof menuIcons];
  if (props.menuKey.includes('dashboard')) return DashboardIcon;
  if (props.menuKey.includes('plugin')) return ExtensionIcon;
  return AppIcon;
});
</script>
