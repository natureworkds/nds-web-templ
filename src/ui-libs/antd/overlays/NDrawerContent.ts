import { defineComponent, h, inject } from 'vue';

import { drawerClose } from './shared';
export const NDrawerContent = /*#__PURE__*/ defineComponent({
  props: { title: String, closable: Boolean, nativeScrollbar: Boolean },
  setup(p, { slots }) {
    const close = inject(drawerClose);
    return () =>
      h('section', { class: 'h-full flex flex-col', role: 'dialog', 'aria-modal': true, 'aria-label': p.title }, [
        h('header', { class: 'flex justify-between items-center p-4' }, [
          h('strong', p.title),
          p.closable ? h('button', { type: 'button', 'aria-label': '关闭', onClick: close }, '×') : null
        ]),
        h('div', { class: 'flex-1 overflow-auto px-4' }, slots.default?.()),
        slots.footer ? h('footer', { class: 'p-4' }, slots.footer()) : null
      ]);
  }
});
