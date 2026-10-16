import { defineComponent, h } from 'vue';

import Empty from 'ant-design-vue/es/empty';

export const NEmpty = /*#__PURE__*/ defineComponent({
  props: { description: String },
  setup(p) {
    return () => h(Empty, { description: p.description });
  }
});
