import { defineComponent, h, ref } from 'vue';
import type { PropType } from 'vue';
import Input from 'ant-design-vue/es/input';

import { size } from './shared';

export const NInput = /*#__PURE__*/ defineComponent({
  inheritAttrs: false,
  props: {
    value: { type: String as PropType<string | null>, default: '' },
    type: { type: String as PropType<'text' | 'password' | 'textarea'>, default: 'text' },
    clearable: Boolean,
    size: { type: String, default: 'medium' },
    placeholder: String,
    autosize: [Boolean, Object]
  },
  emits: { 'update:value': (_value: string) => true, input: (_value: string) => true },
  setup(p, { attrs, slots, emit, expose }) {
    const element = ref<{ focus(): void; blur(): void }>();
    expose({ focus: () => element.value?.focus(), blur: () => element.value?.blur() });
    const update = (value: string) => {
      emit('update:value', value);
      emit('input', value);
    };
    return () =>
      p.type === 'textarea'
        ? h(
            Input.TextArea,
            {
              ...attrs,
              ref: element,
              value: p.value ?? '',
              placeholder: p.placeholder,
              autoSize: p.autosize,
              'onUpdate:value': update
            },
            slots
          )
        : h(
            Input,
            {
              ...attrs,
              ref: element,
              value: p.value ?? '',
              type: p.type,
              size: size(p.size),
              allowClear: p.clearable,
              placeholder: p.placeholder,
              'onUpdate:value': update
            },
            { ...slots, prefix: slots.prefix }
          );
  }
});
