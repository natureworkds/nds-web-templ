import { defineComponent, h } from 'vue';

import Tooltip from 'ant-design-vue/es/tooltip';
import { placement } from './shared';
export const NTooltip = /*#__PURE__*/ defineComponent({
  props: { placement: String, disabled: Boolean, zIndex: Number },
  setup(p, { slots }) {
    return () =>
      p.disabled
        ? slots.trigger?.()
        : h(
            Tooltip,
            { zIndex: p.zIndex, placement: placement(p.placement) },
            {
              default: slots.trigger,
              title: slots.default
            }
          );
  }
});
