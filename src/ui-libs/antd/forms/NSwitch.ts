import { defineComponent, h } from 'vue';
import type { PropType } from 'vue';
import Switch from 'ant-design-vue/es/switch';

import type { SwitchValue } from './shared';
export const NSwitch = /*#__PURE__*/ defineComponent({
  inheritAttrs: false,
  props: {
    value: [Boolean, String, Number] as PropType<SwitchValue>,
    checkedValue: { type: [Boolean, String, Number] as PropType<SwitchValue>, default: true },
    uncheckedValue: { type: [Boolean, String, Number] as PropType<SwitchValue>, default: false }
  },
  emits: { 'update:value': (_value: SwitchValue) => true },
  setup(p, { attrs, emit }) {
    return () =>
      h(Switch, {
        ...attrs,
        checked: p.value === p.checkedValue,
        'onUpdate:checked': (checked: SwitchValue) => emit('update:value', checked ? p.checkedValue : p.uncheckedValue)
      });
  }
});
