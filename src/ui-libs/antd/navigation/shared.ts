import { h } from 'vue';
import type { VNode } from 'vue';
import { Divider, SubMenu, Item } from 'ant-design-vue/es/menu';

import type { UiOption } from '../../types';
export const renderLabel = (label: UiOption['label']) => (typeof label === 'function' ? label() : label);
export function renderOptions(options: UiOption[]): VNode[] {
  return options.map(option => {
    if (option.type === 'divider') return h(Divider);
    if (option.children?.length)
      return h(
        SubMenu,
        { key: option.key, disabled: option.disabled },
        {
          title: () => renderLabel(option.label),
          icon: option.icon,
          default: () => renderOptions(option.children!)
        }
      );
    return h(
      Item,
      { key: option.key, disabled: option.disabled },
      { default: () => renderLabel(option.label), icon: option.icon }
    );
  });
}
