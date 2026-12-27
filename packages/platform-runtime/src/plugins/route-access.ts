import type { Router, RouteRecordRaw } from 'vue-router';

export interface VisiblePluginRoutes {
  readonly routes: RouteRecordRaw[];
  readonly signature: string;
}

function project(records: readonly RouteRecordRaw[], allowed: (name:string)=>boolean):RouteRecordRaw[]{
  return records.flatMap(record=>{
    const name=typeof record.name==='string'?record.name:undefined;
    // A named parent can render its own component, so a child grant never implicitly grants it.
    if(name&&!allowed(name))return [];
    const children=project(record.children??[],allowed);
    if(!name&&!children.length)return [];
    return [{...record,...(record.children?{children}:{})} as RouteRecordRaw];
  });
}

function signature(records:readonly RouteRecordRaw[]):string{
  return JSON.stringify(records.map(r=>[r.path,String(r.name??''),signature(r.children??[])]));
}

export function visiblePluginRoutes(routes:readonly RouteRecordRaw[],allowed?: (name:string)=>boolean):VisiblePluginRoutes{
  const visible=allowed?project(routes,allowed):[...routes];
  return {routes:visible,signature:signature(visible)};
}

export function registerVisiblePluginRoutes(router:Router,routes:readonly RouteRecordRaw[]):Array<()=>void>{
  const remove:Array<()=>void>=[];
  try{
    for(const route of routes)remove.push(router.addRoute(route));
    return remove;
  }catch(error){
    for(const undo of remove.reverse())undo();
    throw error;
  }
}

/** Reserve ALL trusted definitions even if the active permission projection registers only some routes. */
export function extractPluginRouteInfo(routes:readonly RouteRecordRaw[],parent=''):Array<{name?:string;path:string}>{
  return routes.flatMap(route=>{
    const path=route.path.startsWith('/')?route.path:parent.replace(/\/+$/,'')+'/'+route.path;
    return [{name:route.name==null?undefined:String(route.name),path},...extractPluginRouteInfo(route.children??[],path)];
  });
}
