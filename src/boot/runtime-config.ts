import { defineBoot } from '#q-app';
import { loadRuntimeConfig, showConfigurationError } from '../config/runtime';
export default defineBoot(async () => {
  try {
    await loadRuntimeConfig();
  } catch (error) {
    showConfigurationError(error);
    throw error;
  }
});
