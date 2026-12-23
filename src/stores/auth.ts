import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useLayoutStore } from './layout';

const DEMO_USER_STORAGE_KEY = 'nds:demo-user-id';

function readInitialDemoUserId(): string {
  if (typeof window === 'undefined') return 'operator-alice';
  try {
    const saved = window.sessionStorage.getItem(DEMO_USER_STORAGE_KEY);
    return saved !== null ? saved : 'operator-alice';
  } catch {
    return 'operator-alice';
  }
}

function defaultPermissionsFor(id: string): string[] {
  if (id === 'operator-alice') return ['map:read', 'map:admin'];
  if (id) return ['map:read'];
  return [];
}

export const useAuthStore = defineStore('nds-auth', () => {
  const initialUserId = readInitialDemoUserId();
  const userId = ref<string>(initialUserId);
  const permissions = ref<string[]>(defaultPermissionsFor(initialUserId));

  function setSession(nextUserId: string, nextPermissions: string[]) {
    userId.value = nextUserId;
    permissions.value = [...nextPermissions];
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(DEMO_USER_STORAGE_KEY, nextUserId);
      } catch {
        // Ignore sessionStorage restrictions
      }
    }
    useLayoutStore().hydrateForUser(nextUserId);
  }

  return {
    userId,
    permissions,
    setSession
  };
});
