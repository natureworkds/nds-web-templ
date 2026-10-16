import { defineComponent, h } from 'vue';
import type { PropType } from 'vue';
import Input from 'ant-design-vue/es/input';

export const NColorPicker = /*#__PURE__*/ defineComponent({
  props: {
    value: { type: String, default: '#000000' },
    disabled: Boolean,
    showAlpha: { type: Boolean, default: true },
    swatches: Array as PropType<string[]>
  },
  emits: { 'update:value': (_value: string) => true },
  setup(p, { emit }) {
    function update(value: string) {
      if (CSS.supports('color', value) && (p.showAlpha || /^#[\da-f]{6}$/iu.test(value))) emit('update:value', value);
    }
    return () =>
      h('div', { class: 'flex flex-wrap items-center gap-1' }, [
        h('input', {
          type: 'color',
          disabled: p.disabled,
          value: /^#[\da-f]{6}$/iu.test(p.value) ? p.value : '#000000',
          'aria-label': '颜色',
          onInput: (event: Event) => update((event.target as HTMLInputElement).value)
        }),
        h(Input, {
          value: p.value,
          disabled: p.disabled,
          size: 'small',
          style: { width: '100px' },
          'aria-label': '颜色值',
          'onUpdate:value': update
        }),
        ...(p.swatches ?? []).map(value =>
          h('button', {
            type: 'button',
            disabled: p.disabled,
            'aria-label': value,
            style: { background: value, width: '16px', height: '16px' },
            onClick: () => update(value)
          })
        )
      ]);
  }
});
