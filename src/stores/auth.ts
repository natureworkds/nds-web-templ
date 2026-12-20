import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useAuthStore = defineStore('nds-auth', () => {
  const userId = ref<string>('operator-alice');
  const permissions = ref<string[]>(['map:read', 'map:admin']);

  function setSession(nextUserId: string, nextPermissions: string[]) {
    userId.value = nextUserId;
    permissions.value = [...nextPermissions];
  }

  return {
    userId,
    permissions,
    setSession
  };
});
