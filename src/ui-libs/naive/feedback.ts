import { useDialog as useNativeDialog } from 'naive-ui';
import type { UiDialogApi } from '../types';
import { onScopeDispose } from 'vue';
export function useDialog(): UiDialogApi {
  const dialog = useNativeDialog();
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
        dialog.warning({
          ...options,
          positiveText: options.positiveText ?? '确定',
          negativeText: options.negativeText ?? '取消',
          onPositiveClick: () => finish(true),
          onNegativeClick: () => finish(false),
          onClose: () => finish(false),
          onMaskClick: () => finish(false),
          onAfterLeave: () => finish(false)
        });
      });
    }
  };
}
