import { defineComponent, h } from 'vue';

import Checkbox from 'ant-design-vue/es/checkbox';

export const NCheckbox = /*#__PURE__*/ defineComponent({
  props: { checked: Boolean },
  emits: { 'update:checked': (_value: boolean) => true },
  setup(p, { slots, emit }) {
    return () =>
      h(Checkbox, { checked: p.checked, 'onUpdate:checked': (value: boolean) => emit('update:checked', value) }, slots);
  }
});
