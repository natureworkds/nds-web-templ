import type { VNodeChild } from 'vue';
export interface UiProviderProps {
  dark: boolean;
  locale: App.I18n.LangType;
  colors: App.Theme.ThemeColor;
  settings: App.Theme.ThemeSetting;
  overrides?: {
    naive?: App.Theme.NaiveUIThemeOverride;
    antd?: import('ant-design-vue/es/config-provider/context').ThemeConfig;
  };
}
export interface UiWatermarkProps {
  content: string;
  cross?: boolean;
  fullscreen?: boolean;
  fontSize?: number;
  lineHeight?: number;
  width?: number;
  height?: number;
  xOffset?: number;
  yOffset?: number;
  rotate?: number;
  zIndex?: number;
  fontColor?: string;
}
export interface UiHandle {
  destroy(): void;
}
export interface UiInputHandle {
  focus(): void;
  blur(): void;
}
export interface UiConfirmOptions {
  title: string;
  content: string;
  positiveText?: string;
  negativeText?: string;
}
export interface UiDialogApi {
  confirm(options: UiConfirmOptions): Promise<boolean>;
}
export interface UiMessageApi {
  success(content: string): UiHandle;
  error(content: string): UiHandle;
  warning(content: string): UiHandle;
  info(content: string): UiHandle;
  loading(content: string): UiHandle;
}
export interface UiNotificationOptions {
  title: string;
  content: string;
  duration?: number;
  action?: () => VNodeChild;
  onClose?: () => void;
}
export interface UiNotificationApi {
  create(options: UiNotificationOptions): UiHandle;
}
export interface UiLoadingBarApi {
  start(): void;
  finish(): void;
  error(): void;
}
export type UiKey = string | number;
export interface UiOption {
  key?: UiKey;
  value?: UiKey;
  label?: string | (() => VNodeChild);
  icon?: () => VNodeChild;
  children?: UiOption[];
  disabled?: boolean;
  type?: string;
}
