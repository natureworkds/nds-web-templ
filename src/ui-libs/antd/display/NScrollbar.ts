import { defineComponent, h } from 'vue';

export const NScrollbar = /*#__PURE__*/ defineComponent({
  setup(_, { slots }) {
    return () => h('div', { style: { overflow: 'auto', maxHeight: 'inherit' } }, slots.default?.());
  }
});
