import { defineComponent, h } from 'vue';

import Button from 'ant-design-vue/es/button';

import { size } from './shared';

export const NButton = /*#__PURE__*/ defineComponent({
  inheritAttrs: false,
  props: {
    type: String,
    size: { type: String, default: 'medium' },
    text: Boolean,
    quaternary: Boolean,
    dashed: Boolean,
    focusable: { type: Boolean, default: true },
    ghost: Boolean,
    round: Boolean,
    tag: String,
    href: String
  },
  setup(p, { attrs, slots }) {
    return () =>
      h(
        Button,
        {
          ...attrs,
          size: size(p.size),
          ghost: p.ghost,
          shape: p.round ? 'round' : undefined,
          type: p.text || p.quaternary ? 'text' : p.dashed ? 'dashed' : p.type === 'primary' ? 'primary' : 'default',
          tabindex: p.focusable ? undefined : -1,
          danger: p.type === 'error',
          href: p.href
        },
        slots
      );
  }
});
