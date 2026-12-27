import type { Router } from 'vue-router';
import { isNavTarget, routeTargetPath, type NavItem, type NavTarget } from '@nds/shell/navigation';
import type { NavigationResources } from '../config/navigation-resources';
import { EMBEDDED_PATH_PREFIX, EMBEDDED_ROUTE_NAME } from './modules/paths';

export function embeddedPath(id: string) { return EMBEDDED_PATH_PREFIX + '/' + id; }
export function frameMenuKey(id: string) { return 'frame:' + id; }
export function resourceMenuItems(resources: NavigationResources): NavItem[] {
  const children: NavItem[]=[
    ...Object.values(resources.frames).filter(item=>item.menu).map(item=>({
      key:frameMenuKey(item.id),label:item.label,icon:item.icon,
      target:{type:'iframe' as const,resourceId:item.id}
    })),
    ...Object.values(resources.links).filter(item=>item.menu).map(item=>({
      key:'link:'+item.id,label:item.label,icon:item.icon,
      target:{type:'external' as const,linkId:item.id,open:item.open}
    }))
  ];
  return children.length ? [{key:'integrations',label:'外部系统',icon:'swap',children}] : [];
}

/** Initial external destination is validated by the deployed registry; browser controls subsequent navigation. */
export function openTrustedLink(resources: NavigationResources, id: string, open?: 'same-tab' | 'new-tab'): boolean {
  const link=resources.links[id];
  if(!link || (open!==undefined && open!==link.open) || typeof document==='undefined') return false;
  const a=document.createElement('a');
  a.href=link.url; a.target=link.open==='new-tab'?'_blank':'_self';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';
  document.body.append(a);
  try { a.click(); return true; } finally { a.remove(); }
}

/** Host router stays the only route executor; Shell only supplies a validated target. */
export function createHostNavigator(router: Router, resources: NavigationResources, authorize?: (target:NavTarget)=>boolean) {
  return async (target: NavTarget): Promise<boolean> => {
    if(!isNavTarget(target)||authorize&&!authorize(target)) return false;
    if(target.type==='external') return openTrustedLink(resources,target.linkId,target.open);
    const path=target.type==='iframe'
      ? resources.frames[target.resourceId] ? embeddedPath(target.resourceId) : undefined
      : routeTargetPath(target);
    if(!path) return false;
    try {
      const failure=await router.push(path);
      if(authorize)return router.currentRoute.value.fullPath===router.resolve(path).fullPath;
      return !failure||router.currentRoute.value.fullPath===router.resolve(path).fullPath;
    }catch{return false;}
  };
}
export function currentFrame(resources: NavigationResources, name: unknown, resourceId: unknown) {
  return name===EMBEDDED_ROUTE_NAME&&typeof resourceId==='string' ? resources.frames[resourceId] : undefined;
}
/** Additive, document-lifetime CSP backstop before any configured iframe is mounted. */
export function installFrameOriginPolicy(resources: NavigationResources, doc:Document=document) {
  if(!resources.frameOrigins.length||doc.getElementById('nds-navigation-frame-policy'))return;
  const meta=doc.createElement('meta');
  meta.id='nds-navigation-frame-policy';meta.httpEquiv='Content-Security-Policy';
  meta.content='frame-src '+resources.frameOrigins.join(' ');
  doc.head.append(meta);
}
