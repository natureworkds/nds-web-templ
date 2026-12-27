import type { AccessRuntime, MenuNode, RouteGrant } from '@nds/access';
import type { Router } from 'vue-router';
import type { NavItem } from '@nds/shell/navigation';
import type { NavigationResources } from '../config/navigation-resources';
import { ACCESS_DENIED_ROUTE, ACCESS_SAFE_ROUTES, menuPath, type AccessCatalog, type CatalogPage } from './access-catalog';
import { EMBEDDED_PATH_PREFIX, EMBEDDED_ROUTE_NAME } from './modules/paths';

type ResolveGrant=(grant:RouteGrant)=>ReturnType<AccessRuntime['resolve']>;
export interface RouteIdentity{
  readonly name?:unknown;
  readonly path:string;
  readonly params:Readonly<Record<string,unknown>>;
  readonly matched?:readonly {name?:unknown}[];
}

/** Safe public error pages are not business permissions; even hidden product routes need a grant. */
export function isRouteAuthorized(route:RouteIdentity,catalog:AccessCatalog,resolve:ResolveGrant,demo=false):boolean{
  const name=typeof route.name==='string'?route.name:undefined;
  if(name===EMBEDDED_ROUTE_NAME){
    const resource=route.params.resourceId;
    if(typeof resource!=='string')return false;
    const grant={kind:'iframe' as const,resourceId:resource};
    // Unknown demo resource may render the existing inert unavailable page, never an iframe.
    return !!resolve(grant)||(demo&&!catalog.registry.resolve(grant));
  }
  if(name==='not-found'){
    const known=catalog.routeNameForPath(route.path);
    // A known plugin path that was not registered is unavailable even if a child-only grant exists.
    return !known;
  }
  if(name&&ACCESS_SAFE_ROUTES.has(name))return true;
  if(!name||!resolvePage(name,catalog,resolve))return false;
  return (route.matched??[]).every(record=>typeof record.name!=='string'||record.name===name||!!resolvePage(record.name,catalog,resolve));
}
export function resolvePage(name:string,catalog:AccessCatalog,resolve:ResolveGrant){
  const key=catalog.registry.pageKeyForRoute(name);
  return key?resolve({kind:'page',pageKey:key}):undefined;
}
export const deniedLocation={name:ACCESS_DENIED_ROUTE} as const;

/** Convert backend-approved menu tree into the Shell's URL/ID view, using only trusted frontend data. */
export function projectAuthorizedMenus(
  menus:readonly MenuNode[],catalog:AccessCatalog,resources:NavigationResources,resolve:ResolveGrant,
  canShowPage:(page:CatalogPage)=>boolean=()=>true
):NavItem[]{
  return menus.flatMap((node):NavItem[]=>{
    const meta={key:node.key,label:node.label,icon:node.icon,
      ...(node.key==='dashboard'&&node.label==='仪表盘'?{shortLabel:'仪表'}:
        node.key==='workspace'&&node.label==='工作台'?{shortLabel:'工作台'}:
        node.key==='plugins'&&node.label==='业务插件'?{shortLabel:'插件'}:{})};
    if(node.kind==='group'){
      const children=projectAuthorizedMenus(node.children,catalog,resources,resolve,canShowPage);
      return children.length?[{...meta,children}]:[];
    }
    const target=resolve(node.target);
    if(!target)return [];
    if(target.kind==='page'){
      const page=catalog.page(target.pageKey),path=page&&menuPath(page);
      if(!page||!path||!canShowPage(page))return [];
      return [{...meta,target:{type:'route',path}}];
    }
    if(target.kind==='iframe'&&resources.frames[target.resourceId])return [{...meta,target:{type:'iframe',resourceId:target.resourceId}}];
    if(target.kind==='external'&&resources.links[target.linkId])return [{...meta,target:{type:'external',linkId:target.linkId,open:resources.links[target.linkId].open}}];
    return [];
  });
}

/** Central tab authorization works even when AdminShell is not mounted. */
export function isTabAuthorized(
  tab:{path:string;name?:string;fullPath?:string},router:Router,
  authorize:(route:RouteIdentity)=>boolean,resolve:ResolveGrant
):boolean{
  if(tab.path.startsWith(EMBEDDED_PATH_PREFIX+'/')){
    const id=tab.path.slice(EMBEDDED_PATH_PREFIX.length+1);
    return tab.name==='frame:'+id&&!!resolve({kind:'iframe',resourceId:id});
  }
  const route=router.resolve(tab.fullPath||tab.path);
  return route.name!=='not-found'&&authorize(route);
}
