import { createPinia } from 'pinia';
import { defineStore } from '#q-app';
import { resetSetupStore } from './plugins';

export default defineStore(() => {
  const store = createPinia();
  store.use(resetSetupStore);
  return store;
});
