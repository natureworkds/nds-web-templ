import { ref } from 'vue';

export const aiDrawerOpen = ref(false);
export const aiEngineInitialized = ref(false);
export const aiRegistered = ref(false);

export function registerAiLazyEntry() {
  aiRegistered.value = true;
}

export function openAiAssistant() {
  aiDrawerOpen.value = true;
}
