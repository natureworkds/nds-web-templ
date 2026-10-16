import { defineComponent, h } from 'vue';

export const NInputGroup = /*#__PURE__*/ defineComponent({
  setup(_, { slots }) {
    return () => h('div', { class: 'flex' }, slots.default?.());
  }
});
