import { ref } from 'vue';

export const aiDrawerOpen = ref(false);
export const aiDrawerMounted = ref(false);
export const aiPresetPrompt = ref('');
export const aiEngineInitialized = ref(false);
export const aiEntryRegistered = ref(false);

export function registerAiEntry() {
  aiEntryRegistered.value = true;
}

export function openAiAssistant(presetPrompt?: string) {
  if (presetPrompt) aiPresetPrompt.value = presetPrompt;
  aiDrawerMounted.value = true;
  aiDrawerOpen.value = true;
}
