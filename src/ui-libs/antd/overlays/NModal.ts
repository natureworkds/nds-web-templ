import { defineComponent, h } from 'vue';
import type { PropType } from 'vue';
import Modal from 'ant-design-vue/es/modal';

export const NModal = /*#__PURE__*/ defineComponent({
  inheritAttrs: false,
  props: {
    show: Boolean,
    closable: { type: Boolean, default: true },
    preset: String,
    autoFocus: Boolean,
    segmented: Object,
    footerStyle: [String, Object] as PropType<string | Record<string, string>>
  },
  emits: { 'update:show': (_value: boolean) => true, 'after-leave': () => true },
  setup(p, { slots, attrs, emit }) {
    return () =>
      h(
        Modal,
        {
          ...attrs,
          open: p.show,
          closable: p.closable,
          footer: slots.footer ? undefined : null,
          afterClose: () => emit('after-leave'),
          onCancel: () => emit('update:show', false)
        },
        {
          default: slots.default,
          footer: slots.footer ? () => h('div', { style: p.footerStyle }, slots.footer!()) : undefined
        }
      );
  }
});
