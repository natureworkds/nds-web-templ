import { defineComponent, h } from 'vue';
import type { PropType } from 'vue';
import ConfigProvider from 'ant-design-vue/es/config-provider';
import AntApp from 'ant-design-vue/es/app';
import theme from 'ant-design-vue/es/theme';
import zhCN from 'ant-design-vue/es/locale/zh_CN';
import enUS from 'ant-design-vue/es/locale/en_US';
import type { GlobalThemeOverrides } from 'naive-ui';
import type { UiProviderProps } from '../types';
export const darkTheme = { name: 'dark' };
export const naiveLocales = { 'zh-CN': zhCN, 'en-US': enUS };
export const naiveDateLocales = naiveLocales;
export const UiProvider = /*#__PURE__*/ defineComponent({
  name: 'UiProvider',
  inheritAttrs: false,
  props: {
    dark: Boolean,
    locale: { type: String as PropType<App.I18n.LangType>, default: 'zh-CN' },
    colors: { type: Object as PropType<UiProviderProps['colors']>, required: true },
    settings: { type: Object as PropType<UiProviderProps['settings']>, required: true },
    overrides: Object as PropType<UiProviderProps['overrides']>
  },
  setup(props, { slots, attrs }) {
    return () =>
      h(
        ConfigProvider,
        {
          autoInsertSpaceInButton: false,
          locale: naiveLocales[props.locale],
          theme: {
            algorithm: props.dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
            ...props.overrides?.antd,
            token: {
              colorPrimary: props.colors.primary,
              colorInfo: props.colors.info,
              colorSuccess: props.colors.success,
              colorWarning: props.colors.warning,
              colorError: props.colors.error,
              borderRadius: props.settings.themeRadius,
              ...props.overrides?.antd?.token
            }
          }
        },
        { default: () => h(AntApp, { ...attrs, style: [{ height: '100%' }, attrs.style] }, slots) }
      );
  }
});
export const NConfigProvider = /*#__PURE__*/ defineComponent({
  name: 'UiAntdConfigProvider',
  inheritAttrs: false,
  props: {
    theme: Object as PropType<{ name: string } | null>,
    themeOverrides: Object as PropType<GlobalThemeOverrides>,
    locale: Object as PropType<typeof zhCN>,
    dateLocale: Object
  },
  setup(props, { slots, attrs }) {
    return () =>
      h(
        ConfigProvider,
        {
          autoInsertSpaceInButton: false,
          locale: props.locale,
          theme: {
            algorithm: props.theme ? theme.darkAlgorithm : theme.defaultAlgorithm,
            token: {
              colorPrimary: props.themeOverrides?.common?.primaryColor,
              colorSuccess: props.themeOverrides?.common?.successColor,
              colorWarning: props.themeOverrides?.common?.warningColor,
              colorError: props.themeOverrides?.common?.errorColor,
              borderRadius: Number.parseFloat(props.themeOverrides?.common?.borderRadius ?? '6')
            }
          }
        },
        { default: () => h(AntApp, { ...attrs, style: [{ height: '100%' }, attrs.style] }, slots) }
      );
  }
});
const provider = () =>
  defineComponent({
    setup(_, { slots }) {
      return () => slots.default?.();
    }
  });
export const NMessageProvider = provider();
export const NDialogProvider = provider();
export const NNotificationProvider = provider();
export const NLoadingBarProvider = provider();
