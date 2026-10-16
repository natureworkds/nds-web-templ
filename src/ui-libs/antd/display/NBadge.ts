import { defineComponent, h } from 'vue';

import Badge from 'ant-design-vue/es/badge';

export const NBadge = /*#__PURE__*/ defineComponent({
  props: { value: [Number, String], size: String, type: String },
  setup(p, { slots }) {
    return () =>
      h(
        Badge,
        {
          count: p.value,
          size: p.size === 'small' ? 'small' : 'default',
          color: p.type === 'success' ? 'green' : undefined
        },
        slots
      );
  }
});
