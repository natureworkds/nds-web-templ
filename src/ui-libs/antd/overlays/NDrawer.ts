import { defineComponent, h, provide } from 'vue';

import Drawer from 'ant-design-vue/es/drawer';
import { drawerClose } from './shared';
export const NDrawer = /*#__PURE__*/ defineComponent({
  props: { show: Boolean, width: [Number, String], displayDirective: String },
  emits: { 'update:show': (_value: boolean) => true },
  setup(p, { slots, emit }) {
    provide(drawerClose, () => emit('update:show', false));
    return () =>
      h(
        Drawer,
        {
          open: p.show,
          width: p.width,
          closable: false,
          destroyOnClose: p.displayDirective !== 'show',
          onClose: () => emit('update:show', false),
          bodyStyle: { padding: 0 }
        },
        slots
      );
  }
});
