import { defineBoot } from '#q-app';
import { getActivePinia } from 'pinia';
import TDesign from 'tdesign-vue-next';
import '../styles/screen.less';
import { setupCorePlugins } from '../plugins/core';
import { useShellStateStore } from '../stores/shell';
import { createScreenProductThemeController } from '@nds/theme-runtime/screen';

export default defineBoot(({ app }) => {
  setupCorePlugins();
  app.use(TDesign);
  const pinia = getActivePinia();
  if (!pinia) return;
  const shell = useShellStateStore(pinia);
  const theme = createScreenProductThemeController();
  shell.setActiveShell('screen');
  shell.setThemeMode('dark');
  theme.apply('screen');
  app.provide('nds-screen-product-theme', theme);
  app.onUnmount(() => theme.dispose());
});
