import { ref } from 'vue';

export const aiDrawerOpen = ref(false);
export const aiDrawerMounted = ref(false);
export const aiPresetPrompt = ref('');
export const aiEngineInitialized = ref(false);
export const aiEntryRegistered = ref(false);

let permit:()=>boolean=()=>true;
export function registerAiEntry(authorize:()=>boolean=()=>true) {
  permit=authorize;
  aiEntryRegistered.value = true;
}

export function openAiAssistant(presetPrompt?: string) {
  if(!permit())return;
  if (presetPrompt) aiPresetPrompt.value = presetPrompt;
  aiDrawerMounted.value = true;
  aiDrawerOpen.value = true;
}
