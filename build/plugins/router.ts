import ElegantVueRouter from '@elegant-router/vue/vite';

export function setupElegantRouter() {
  return ElegantVueRouter({
    pageDir: 'src/pages',
    layouts: { base: 'src/layouts/base-layout/index.vue', blank: 'src/layouts/blank-layout/index.vue' },
    onRouteMetaGen(name) {
      const framePage = ['403', '404', '500', 'iframe-page'].includes(name);
      return {
        title: name,
        i18nKey: 'route.' + name,
        constant: framePage,
        hideInMenu: framePage,
        ...(name === 'home' ? { icon: 'mdi:home-outline' } : {}),
        ...(name === 'ui-contract' ? { keepAlive: true } : {})
      };
    }
  });
}
