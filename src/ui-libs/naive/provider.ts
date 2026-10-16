import { computed, defineComponent, h } from 'vue';
import type { PropType } from 'vue';
import { NConfigProvider, darkTheme } from 'naive-ui';
import type { UiProviderProps } from '../types';
import { naiveLocales, naiveDateLocales } from '@/locales/naive';
import { getNaiveTheme } from './theme';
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
    const overrides = computed(() => getNaiveTheme(props.colors, props.settings, props.overrides?.naive));
    return () =>
      h(
        NConfigProvider,
        {
          ...attrs,
          theme: props.dark ? darkTheme : null,
          themeOverrides: overrides.value,
          locale: naiveLocales[props.locale],
          dateLocale: naiveDateLocales[props.locale]
        },
        slots
      );
  }
});
