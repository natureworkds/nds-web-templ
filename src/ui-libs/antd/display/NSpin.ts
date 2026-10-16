import { defineComponent, h } from 'vue';

import Spin from 'ant-design-vue/es/spin';

export const NSpin = /*#__PURE__*/ defineComponent({
  inheritAttrs: false,
  props: { show: Boolean, size: [Number, String], description: String, contentClass: String },
  setup(p, { attrs, slots }) {
    return () =>
      h(
        Spin,
        { ...attrs, spinning: p.show, tip: p.description, size: 'large', wrapperClassName: p.contentClass },
        slots
      );
  }
});
