import type { ElegantConstRoute } from '@elegant-router/types';
import { generatedRoutes } from '../elegant/routes';
import { layouts, views } from '../elegant/imports';
import { transformElegantRoutesToVueRoutes } from '../elegant/transform';

export function createStaticRoutes() {
  return generatedRoutes.map(route => {
    if (['403', '404', '500', 'iframe-page'].includes(route.name) && typeof route.component === 'string') {
      return { ...route, component: route.component.replace('layout.base$', 'layout.blank$') };
    }
    return route;
  }) as ElegantConstRoute[];
}

export function getVueRoutes(routes: ElegantConstRoute[]) {
  return transformElegantRoutesToVueRoutes(routes, layouts, views);
}
