import { defineBoot } from '#q-app';
import '../plugins/assets';
import {
  setupAppErrorHandle,
  setupAppVersionNotification,
  setupDayjs,
  setupIconifyOffline,
  setupLoading,
  setupNProgress
} from '../plugins';
import { setupI18n } from '../locales';
import { useRouteStore } from '../stores/modules/route';
import { useTabStore } from '../stores/modules/tab';
import { useThemeStore } from '../stores/modules/theme';

/** CLI 唯一装配 Router/Pinia，静态菜单在首次路由匹配之前完成。 */
export default defineBoot(async ({ app, router }) => {
  setupLoading();
  setupNProgress();
  setupIconifyOffline();
  setupDayjs();
  setupI18n(app);
  setupAppErrorHandle(app);
  useThemeStore();
  const stopVersionCheck = setupAppVersionNotification();
  app.onUnmount(stopVersionCheck);
  if (import.meta.hot) import.meta.hot.dispose(stopVersionCheck);
  await useRouteStore().initConstantRoute();
  router.afterEach(to => {
    if (to.name && to.name !== 'not-found' && to.name !== 'root') {
      useTabStore().initTabStore(to as App.Global.TabRoute);
    }
  });
});
