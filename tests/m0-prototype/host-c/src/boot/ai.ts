import { defineBoot } from '#q-app';
import { registerAiLazyEntry } from '../ai/entry';

// Strictly registers entry state only — NEVER imports @tdesign-vue-next/chat here (R10)
export default defineBoot(() => {
  registerAiLazyEntry();
});
