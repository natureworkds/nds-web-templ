import { createVNode, defineComponent } from 'vue';
import type { PropType } from 'vue';
import Select from 'ant-design-vue/es/select';

import type { SelectProps, SelectValue } from 'ant-design-vue/es/select';
import type { UiOption } from '../../types';
import { size } from './shared';

export const NSelect = /*#__PURE__*/ defineComponent({
  inheritAttrs: false,
  props: {
    value: [String, Number],
    options: { type: Array as PropType<UiOption[]>, default: () => [] },
    size: { type: String, default: 'medium' }
  },
  emits: { 'update:value': (_value: string | number) => true },
  setup(p, { attrs, emit }) {
    return () =>
      createVNode(Select, {
        ...attrs,
        value: p.value,
        size: size(p.size),
        options: p.options,
        'onUpdate:value': (value: SelectValue) => {
          if (typeof value === 'string' || typeof value === 'number') emit('update:value', value);
        }
      } satisfies SelectProps);
  }
});
