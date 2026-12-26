import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { useLayoutStore } from '../../../stores/layout';
import {
  createThemeImportGate,
  exportThemeFile,
  type ThemeFileKind,
  type ThemeImportResult
} from '../../../theme/admin-theme-files';
import { download } from './download';

type PreparedImport = Extract<ThemeImportResult, { status: 'ready' }>;

export function useThemeFiles(openEditor: () => void) {
  const layout = useLayoutStore();
  const pending = shallowRef<PreparedImport | null>(null);
  const busy = ref(false);
  const feedback = ref('');
  const input = ref<HTMLInputElement>();
  const source = computed(() => (layout.adminTheme.draft ? '当前预览' : '已保存主题'));
  const gate = createThemeImportGate(() => ({
    user: layout.activeUserId,
    shell: layout.activeShell,
    revision: layout.adminTheme.revision,
    brand: layout.adminTheme.effective.brandInput
  }));
  let operation = 0;

  function cancel() {
    operation += 1;
    gate.cancel();
    busy.value = false;
    pending.value = null;
    feedback.value = '';
  }

  function exportFile(kind: ThemeFileKind) {
    const file = exportThemeFile(layout.adminTheme.effective, kind);
    download(file.name, file.text, file.type);
  }

  function pickFile() {
    cancel();
    input.value?.click();
  }

  function apply(prepared: PreparedImport) {
    if (!gate.isCurrent(prepared.ticket)) {
      pending.value = null;
      feedback.value = '主题草稿或会话已变化，请重新导入。';
      return;
    }
    if (!layout.adminTheme.change(prepared.profile)) {
      pending.value = null;
      feedback.value = '配置不合法，当前草稿未修改。';
      return;
    }
    cancel();
    openEditor();
  }

  async function readFile(event: Event) {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    // Permit selecting the same file again after invalid input or cancellation.
    target.value = '';
    if (!file) return;
    cancel();
    const current = operation;
    busy.value = true;
    const result = await gate.read(file);
    if (current !== operation) return;
    busy.value = false;
    if (result.status === 'invalid') {
      feedback.value = '配置不合法：仅支持本工具导出的 v1/v2 JSON，最大 64 KiB。';
      return;
    }
    if (result.status === 'stale') {
      feedback.value = '主题草稿或会话已变化，请重新导入。';
      return;
    }
    if (layout.adminTheme.dirty) pending.value = result;
    else apply(result);
  }

  function confirm() {
    if (pending.value) apply(pending.value);
  }

  function decline() {
    cancel();
    feedback.value = '已取消导入，现有草稿保持不变。';
  }

  watch([() => layout.activeUserId, () => layout.activeShell], cancel, { flush: 'sync' });
  onBeforeUnmount(cancel);
  return { input, source, pending, busy, feedback, cancel, exportFile, pickFile, readFile, confirm, decline };
}
