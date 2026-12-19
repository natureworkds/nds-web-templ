import { defineBoot } from '#q-app';
import TDesign from 'tdesign-vue-next';
import '../styles/index.less';
import { setupCorePlugins } from '../plugins/core';

export default defineBoot(({ app }) => {
  setupCorePlugins();
  app.use(TDesign);
});
