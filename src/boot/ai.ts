import { defineBoot } from '#q-app';
import { useAuthStore } from '../stores/auth';
import { registerAiEntry } from '../ai/entry';

/** 仅注册 AI 助手入口状态；严禁在 boot 期导入 @tdesign-vue-next/chat（R10） */
export default defineBoot(() => {
  const auth=useAuthStore();
  registerAiEntry(()=>auth.canCapability('ai:open'));
});
