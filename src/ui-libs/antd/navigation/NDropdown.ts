import { defineComponent, h } from 'vue';
import type { PropType } from 'vue';
import Dropdown from 'ant-design-vue/es/dropdown';
import Menu from 'ant-design-vue/es/menu';

import type { UiKey, UiOption } from '../../types';
import { renderOptions } from './shared';
export const NDropdown = /*#__PURE__*/ defineComponent({
  inheritAttrs: false,
  props: {
    options: { type: Array as PropType<UiOption[]>, default: () => [] },
    value: [String, Number],
    trigger: { type: String, default: 'hover' },
    show: { type: Boolean, default: undefined },
    placement: String,
    x: Number,
    y: Number
  },
  emits: { select: (_key: UiKey) => true, clickoutside: () => true },
  setup(p, { slots, emit, attrs }) {
    const menu = () =>
      h(
        Menu,
        {
          selectedKeys: p.value === undefined ? [] : [p.value],
          onClick: ({ key }: { key: UiKey }) => emit('select', key)
        },
        { default: () => renderOptions(p.options) }
      );
    return () => {
      if (p.trigger === 'manual')
        return p.show
          ? h(
              'div',
              { style: { position: 'fixed', inset: '0', zIndex: 2000 }, onPointerdown: () => emit('clickoutside') },
              [
                h(
                  'div',
                  {
                    style: { position: 'absolute', left: p.x + 'px', top: p.y + 'px', minWidth: '150px' },
                    onPointerdown: (event: Event) => event.stopPropagation()
                  },
                  [menu()]
                )
              ]
            )
          : null;
      return h(
        Dropdown,
        {
          ...attrs,
          trigger: [p.trigger === 'click' ? 'click' : 'hover'],
          placement: p.placement?.startsWith('top') ? 'topLeft' : 'bottomLeft',
          open: p.show,
          onOpenChange: (value: boolean) => {
            if (!value) emit('clickoutside');
          }
        },
        { default: slots.default, overlay: menu }
      );
    };
  }
});
