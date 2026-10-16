import { useRouter } from 'vue-router';
import type { RouteLocationRaw } from 'vue-router';
import type { RouteKey } from '@elegant-router/types';
import { router as globalRouter } from '@/router';

/** 库无关的导航入口；V1 不提供登录跳转或认证回调。 */
export function useRouterPush(inSetup = true) {
  const router = inSetup ? useRouter() : globalRouter;
  const routerPush = router.push;
  const routerBack = router.back;
  function routerPushByKey(key: RouteKey, options?: App.Global.RouterPushOptions) {
    const location: RouteLocationRaw = { name: key, ...options };
    return routerPush(location);
  }
  function routerPushByKeyWithMetaQuery(key: RouteKey) {
    const meta = router.getRoutes().find(route => route.name === key)?.meta;
    const query = Object.fromEntries((meta?.query ?? []).map(item => [item.key, item.value]));
    return routerPushByKey(key, { query });
  }
  const toHome = () => routerPushByKey('root');
  return { routerPush, routerBack, routerPushByKey, routerPushByKeyWithMetaQuery, toHome };
}
