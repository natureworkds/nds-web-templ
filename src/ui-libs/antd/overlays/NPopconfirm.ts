import { defineComponent, h } from 'vue';

import Popconfirm from 'ant-design-vue/es/popconfirm';

export const NPopconfirm = /*#__PURE__*/ defineComponent({
  props: { positiveText: String, negativeText: String, disabled: Boolean, showIcon: Boolean },
  emits: ['positive-click', 'negative-click'],
  setup(p, { slots, emit }) {
    return () =>
      p.disabled
        ? slots.trigger?.()
        : h(
            Popconfirm,
            {
              okText: p.positiveText,
              cancelText: p.negativeText,
              onConfirm: () => emit('positive-click'),
              onCancel: () => emit('negative-click')
            },
            { default: slots.trigger, title: slots.default }
          );
  }
});
