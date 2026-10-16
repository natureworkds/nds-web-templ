import { createVNode, defineComponent } from 'vue';

import InputNumber from 'ant-design-vue/es/input-number';
import type { InputNumberProps } from 'ant-design-vue/es/input-number';

import { size } from './shared';

export const NInputNumber = /*#__PURE__*/ defineComponent({
  inheritAttrs: false,
  props: {
    value: Number,
    min: Number,
    max: Number,
    step: { type: Number, default: 1 },
    size: { type: String, default: 'medium' }
  },
  emits: { 'update:value': (_value: number | null) => true },
  setup(p, { attrs, emit }) {
    return () =>
      createVNode(InputNumber, {
        ...attrs,
        ...p,
        size: size(p.size),
        'onUpdate:value': (value: number | string | null) =>
          emit('update:value', typeof value === 'string' ? Number(value) : value)
      } satisfies InputNumberProps);
  }
});
