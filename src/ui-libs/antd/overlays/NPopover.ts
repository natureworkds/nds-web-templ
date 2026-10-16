import { defineComponent, h } from 'vue';

import Popover from 'ant-design-vue/es/popover';
import { placement } from './shared';
export const NPopover = /*#__PURE__*/ defineComponent({
  props: { placement: String, trigger: { type: String, default: 'hover' } },
  setup(p, { slots }) {
    return () =>
      h(
        Popover,
        { placement: placement(p.placement), trigger: p.trigger as 'hover' | 'click' },
        { default: slots.trigger, content: slots.default }
      );
  }
});
