import { defineBoot } from '#q-app';
import { initM0RuntimeConfig } from '../config/runtime';

export default defineBoot(() => {
  initM0RuntimeConfig();
});
