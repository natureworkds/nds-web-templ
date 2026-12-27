import { createMemoryHistory, createRouter, type RouteMeta, type RouteRecordRaw, type Router } from 'vue-router';
import { createTrustedPageRegistry, type RouteGrant, type TrustedPageRegistry, type TrustedTarget } from '@nds/access';
import type { NavigationResources } from '../config/navigation-resources';
import { EMBEDDED_ROUTE_NAME } from './modules/paths';

export const ACCESS_DENIED_ROUTE = 'nds-access-denied';
const ACCESS_SAFE_ROUTES_LOCAL = new Set([ACCESS_DENIED_ROUTE, 'not-found', 'unsupported-shell']);

export const ACCESS_SAFE_ROUTES: ReadonlySet<string> = ACCESS_SAFE_ROUTES_LOCAL;

export interface CatalogPage {
  readonly pageKey: string;
  readonly routeName: string;
  readonly path: string;
  readonly meta: RouteMeta;
  readonly pluginId?: string;
}

interface PluginRoutes {
  readonly pluginId: string;
  readonly normalizedRoutes: readonly RouteRecordRaw[];
}

function flatten(routes: readonly RouteRecordRaw[], pluginId: string, parent = ''): CatalogPage[] {
  return routes.flatMap(route => {
    const path = route.path.startsWith('/') ? route.path : parent.replace(/\/+$/, '') + '/' + route.path;
    // A named redirect is evaluated by Router before authorization of the resolved page.
    const name=typeof route.name==='string'&&!route.redirect?route.name:undefined;
    const own=name ? [{pageKey:pluginId+':'+name,routeName:name,path,meta:route.meta??{},pluginId}] : [];
    return [...own,...flatten(route.children??[],pluginId,path)];
  });
}

/** Registry is owned by the host, not by IAM. It tracks trusted active plugin definitions even if their routes are denied. */
export function createAccessCatalog(router: Router, resources: NavigationResources) {
  const basePages: CatalogPage[] = router.getRoutes().flatMap(record => {
    const name=typeof record.name==='string'?record.name:undefined;
    if (!name || record.aliasOf || record.redirect || ACCESS_SAFE_ROUTES.has(name) || name===EMBEDDED_ROUTE_NAME) return [];
    return [{pageKey:name,routeName:name,path:record.path,meta:{...record.meta}}];
  });
  const resourceTargets: Exclude<TrustedTarget,{kind:'page'}>[] = [
    ...Object.keys(resources.frames).map(resourceId=>({kind:'iframe' as const,resourceId})),
    ...Object.keys(resources.links).map(linkId=>({kind:'external' as const,linkId}))
  ];
  let pages = basePages;
  let known = createTrustedPageRegistry([]);
  let shadow = createRouter({history:createMemoryHistory(),routes:[]});
  function prepare(plugins:readonly PluginRoutes[]){
    const next=[...basePages,...plugins.flatMap(p=>flatten(p.normalizedRoutes,p.pluginId))];
    const nextRegistry=createTrustedPageRegistry([
      ...next.map(({pageKey,routeName,pluginId}):TrustedTarget=>({kind:'page',pageKey,routeName,...(pluginId?{pluginId}:{})})),
      ...resourceTargets
    ]);
    // Non-mounted matcher is only for recognition of denied/removed dynamic route URLs.
    // No component is rendered or loaded by resolve().
    const nextShadow=createRouter({history:createMemoryHistory(),routes:[
      ...plugins.flatMap(p=>p.normalizedRoutes),
      {path:'/:pathMatch(.*)*',name:'nds-access-shadow-missing',component:{}}
    ]});
    return {nextRegistry,next,nextShadow};
  }
  function update(plugins: readonly PluginRoutes[]) {
    const prepared=prepare(plugins);
    known=prepared.nextRegistry;pages=prepared.next;shadow=prepared.nextShadow;
  }
  update([]);
  const registry: TrustedPageRegistry=Object.freeze({
    resolve: (grant:RouteGrant)=>known.resolve(grant),
    pageKeyForRoute: (name:string)=>known.pageKeyForRoute(name)
  });
  return {
    registry, update,
    validate(plugins:readonly PluginRoutes[]){prepare(plugins);},
    get pages():readonly CatalogPage[]{return pages;},
    page(pageKey:string){return pages.find(p=>p.pageKey===pageKey);},
    routeNameForPath(path:string){
      const match=shadow.resolve(path);
      return typeof match.name==='string'&&match.name!=='nds-access-shadow-missing'?match.name:undefined;
    },
    grants():RouteGrant[]{
      return [
        ...pages.map(p=>({kind:'page' as const,pageKey:p.pageKey})),
        ...resourceTargets
      ];
    }
  };
}

export type AccessCatalog = ReturnType<typeof createAccessCatalog>;

/** Demo metadata provides a concrete navigable example only; real page routes may be hidden. */
export function menuPath(page: CatalogPage): string | undefined {
  const path=page.path.replace(/:id(?=\/|$)/g,'42');
  return path.includes(':')||path.includes('*')?undefined:path;
}
