import { defineComponent, h } from 'vue';

export const NEllipsis = /*#__PURE__*/ defineComponent({
  setup(_, { slots }) {
    return () =>
      h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, slots.default?.());
  }
});
