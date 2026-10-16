import { createVNode, defineComponent, h } from 'vue';
import type { VNode } from 'vue';
import Tabs, { TabPane } from 'ant-design-vue/es/tabs';
import type { TabsProps } from 'ant-design-vue/es/tabs';

export const NTabs = /*#__PURE__*/ defineComponent({
  inheritAttrs: false,
  props: { value: String, type: String, size: String },
  emits: { 'update:value': (_value: string) => true },
  setup(p, { slots, attrs, emit }) {
    return () =>
      createVNode(
        Tabs,
        {
          ...attrs,
          activeKey: p.value,
          'onUpdate:activeKey': (value: string | number) => emit('update:value', String(value))
        } satisfies TabsProps,
        {
          default: () =>
            slots.default?.().flatMap(node => {
              const nodes = Array.isArray(node.children) ? node.children : [node];
              return nodes
                .filter((item): item is VNode => typeof item === 'object' && item !== null && 'props' in item)
                .map(item => {
                  const children = item.children;
                  const label =
                    children &&
                    typeof children === 'object' &&
                    !Array.isArray(children) &&
                    'default' in children &&
                    typeof children.default === 'function'
                      ? children.default()
                      : item.props?.name;
                  return h(TabPane, { key: item.props?.name, tab: item.props?.tab ?? label });
                });
            })
        }
      );
  }
});
