export {
  NConfigProvider,
  NMessageProvider,
  NDialogProvider,
  NNotificationProvider,
  NLoadingBarProvider,
  NMenu,
  NBreadcrumb,
  NBreadcrumbItem,
  NDropdown,
  NTabs,
  NTab,
  NSwitch,
  NInput,
  NInputNumber,
  NInputGroup,
  NSelect,
  NCheckbox,
  NColorPicker,
  NButton,
  NDataTable,
  NCard,
  NTag,
  NBadge,
  NAvatar,
  NEmpty,
  NEllipsis,
  NScrollbar,
  NSpin,
  NTooltip,
  NPopover,
  NPopconfirm,
  NModal,
  NDrawer,
  NDrawerContent,
  NDivider,
  darkTheme,
  useLoadingBar,
  useMessage,
  useNotification
} from 'naive-ui';
export { default as NWatermark } from '../shared/NWatermark.vue';
export { UiProvider } from './provider';
export type { UiWatermarkProps as WatermarkProps } from '../types';
export { naiveLocales, naiveDateLocales } from '@/locales/naive';
export { useDialog } from './feedback';
export const uiLibrary = 'naive';
