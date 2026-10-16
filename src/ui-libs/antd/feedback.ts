import App from 'ant-design-vue/es/app';
import { h, onScopeDispose } from 'vue';
import type { UiDialogApi, UiLoadingBarApi, UiMessageApi, UiNotificationApi } from '../types';
export function useMessage(): UiMessageApi {
  const { message } = App.useApp();
  const open = (type: 'success' | 'error' | 'warning' | 'info' | 'loading', content: string) => {
    const close = message[type](content);
    return { destroy: () => close() };
  };
  return {
    success: text => open('success', text),
    error: text => open('error', text),
    warning: text => open('warning', text),
    info: text => open('info', text),
    loading: text => open('loading', text)
  };
}
export function useDialog(): UiDialogApi {
  const { modal } = App.useApp();
  const pending = new Set<() => void>();
  onScopeDispose(() => {
    for (const cancel of pending) cancel();
    pending.clear();
  });
  return {
    confirm(options) {
      return new Promise<boolean>(resolve => {
        let settled = false;
        const cancel = () => finish(false);
        const finish = (value: boolean) => {
          if (!settled) {
            settled = true;
            pending.delete(cancel);
            resolve(value);
          }
        };
        pending.add(cancel);
        modal.confirm({
          title: options.title,
          content: options.content,
          okText: options.positiveText ?? '确定',
          cancelText: options.negativeText ?? '取消',
          onOk: () => finish(true),
          onCancel: () => finish(false),
          afterClose: () => finish(false)
        });
      });
    }
  };
}
export function useNotification(): UiNotificationApi {
  const { notification } = App.useApp();
  return {
    create(options) {
      const key = Symbol().toString() + Math.random();
      notification.open({
        key,
        message: options.title,
        description: options.content,
        duration: options.duration === undefined ? 4.5 : options.duration / 1000,
        btn: options.action ? h('div', {}, [options.action()]) : undefined,
        onClose: options.onClose
      });
      return { destroy: () => notification.destroy(key) };
    }
  };
}
export function useLoadingBar(): UiLoadingBarApi {
  return {
    start: () => window.NProgress?.start(),
    finish: () => window.NProgress?.done(),
    error: () => window.NProgress?.done()
  };
}
