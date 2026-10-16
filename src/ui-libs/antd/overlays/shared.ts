import type { InjectionKey } from 'vue';
import type { TooltipProps } from 'ant-design-vue';

export const drawerClose: InjectionKey<() => void> = Symbol('drawer-close');
export const placement = (value?: string): TooltipProps['placement'] => {
  const values: Record<string, NonNullable<TooltipProps['placement']>> = {
    top: 'top',
    bottom: 'bottom',
    left: 'left',
    right: 'right',
    'bottom-start': 'bottomLeft',
    'bottom-end': 'bottomRight',
    'top-start': 'topLeft',
    'top-end': 'topRight',
    'left-start': 'leftTop',
    'left-end': 'leftBottom',
    'right-start': 'rightTop',
    'right-end': 'rightBottom'
  };
  return values[value ?? 'top'] ?? 'top';
};
