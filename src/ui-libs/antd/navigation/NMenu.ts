import { defineComponent, h } from 'vue';
import type { PropType } from 'vue';
import Menu from 'ant-design-vue/es/menu';

import type { UiKey, UiOption } from '../../types';
import { renderOptions } from './shared';
export const NMenu = /*#__PURE__*/ defineComponent({
  inheritAttrs: false,
  props: {
    value: [String, Number],
    options: { type: Array as PropType<UiOption[]>, default: () => [] },
    expandedKeys: { type: Array as PropType<UiKey[]>, default: () => [] },
    mode: String,
    collapsed: Boolean,
    collapsedWidth: Number,
    collapsedIconSize: Number,
    indent: Number,
    inverted: Boolean,
    responsive: Boolean
  },
  emits: { 'update:value': (_key: UiKey) => true, 'update:expanded-keys': (_keys: UiKey[]) => true },
  setup(p, { attrs, emit }) {
    return () =>
      h(
        Menu,
        {
          ...attrs,
          mode: p.mode === 'horizontal' ? 'horizontal' : 'inline',
          selectedKeys: p.value === undefined ? [] : [p.value],
          openKeys: p.collapsed ? [] : p.expandedKeys,
          inlineCollapsed: p.mode === 'horizontal' ? undefined : p.collapsed,
          inlineIndent: p.indent,
          theme: p.inverted ? 'dark' : 'light',
          style: { borderInlineEnd: 0 },
          onSelect: ({ key }: { key: UiKey }) => emit('update:value', key),
          onOpenChange: (keys: UiKey[]) => emit('update:expanded-keys', keys)
        },
        { default: () => renderOptions(p.options) }
      );
  }
});
