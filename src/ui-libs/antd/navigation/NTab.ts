import { defineComponent } from 'vue';

export const NTab = /*#__PURE__*/ defineComponent({
  props: { name: { type: String, required: true }, tab: String },
  setup() {
    return () => null;
  }
});
