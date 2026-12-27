import type { AccessSnapshot, AuthAdapter, MenuNode } from '@nds/access';
import type { NavigationResources } from '../config/navigation-resources';
import { menuPath, type AccessCatalog } from './access-catalog';

type Group = { kind:'group';key:string;label:string;icon?:string;children:MutableNode[] };
type MutableNode = Group | Extract<MenuNode,{kind:'leaf'}>;

function demoIcon(value:unknown):string|undefined{
  if(typeof value!=='string'||!value)return undefined;
  // Normalize frontend plugin metadata before the strict IAM contract. The colon sentinel
  // is a valid Access identifier but cannot resolve any Shell remote asset ID.
  return /^[a-z0-9][a-z0-9.-]{0,62}$/.test(value)?value:'local:fallback';
}
function demoLabel(value:unknown,fallback:string):string{
  const text=typeof value==='string'?value.trim():'';
  return text&&text.length<=160&&!/[\x00-\x1f\x7f]/.test(text)?text:fallback;
}
function iconMeta(value:unknown){
  const icon=demoIcon(value);
  return icon?{icon}:{};
}

function group(key:string,label:string,icon?:string):Group{
  return {kind:'group',key,label:demoLabel(label,key),...iconMeta(icon),children:[]};
}

/** This is explicitly synthetic template navigation, not enterprise authorization. */
export function buildDemoMenus(catalog:AccessCatalog,resources:NavigationResources):readonly MenuNode[]{
  const dashboard=group('dashboard','仪表盘','dashboard');
  const workspace=group('workspace','工作台','app');
  const plugins=group('plugins','业务插件','extension');
  const integrations=group('integrations','外部系统','swap');
  const nested:MutableNode[]=[];
  for(const page of catalog.pages){
    const meta=page.meta;
    if(meta.hidden||meta.shell==='screen'||meta.shell==='blank'||!menuPath(page))continue;
    const leaf:MutableNode={
      kind:'leaf',key:page.routeName,label:demoLabel(meta.title,page.routeName),
      ...iconMeta(meta.icon),
      target:{kind:'page',pageKey:page.pageKey}
    };
    if(page.pluginId)plugins.children.push(leaf);
    else if(meta.group==='dashboard')dashboard.children.push(leaf);
    else if(!meta.menuGroups?.length)workspace.children.push(leaf);
    else{
      let siblings=nested;
      for(const item of meta.menuGroups){
        let node=siblings.find(n=>n.key===item.key);
        if(!node){node=group(item.key,item.label,item.icon);siblings.push(node);}
        if(node.kind!=='group')throw new Error('Conflicting demo menu group');
        siblings=node.children;
      }
      siblings.push(leaf);
    }
  }
  workspace.children.push(...nested);
  for(const item of Object.values(resources.frames))if(item.menu)integrations.children.push({
    kind:'leaf',key:'frame:'+item.id,label:item.label,...iconMeta(item.icon),
    target:{kind:'iframe',resourceId:item.id}
  });
  for(const item of Object.values(resources.links))if(item.menu)integrations.children.push({
    kind:'leaf',key:'link:'+item.id,label:item.label,...iconMeta(item.icon),
    target:{kind:'external',linkId:item.id}
  });
  return [dashboard,workspace,plugins,integrations].filter(g=>g.children.length);
}

export function createDemoAccessAdapter(
  catalog:AccessCatalog, resources:NavigationResources,
  identity:()=>{userId:string;permissions:readonly string[];revision:number}
): AuthAdapter {
  return {
    async load():Promise<AccessSnapshot>{
      const user=identity();
      return {
        // Guest can view the synthetic template; no business operation permissions.
        userId:user.userId||'guest',revision:String(user.revision),permissions:user.permissions,
        menus:buildDemoMenus(catalog,resources),routeGrants:catalog.grants()
      };
    },
    async logout(){}
  };
}
