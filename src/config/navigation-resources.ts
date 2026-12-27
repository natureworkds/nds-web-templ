interface MenuResource {
  readonly id: string;
  readonly label: string;
  readonly icon?: string;
  readonly menu: boolean;
}
export interface TrustedFrame extends MenuResource {
  readonly url: string;
  readonly sandbox: string;
  readonly fallbackLinkId?: string;
}
export interface TrustedLink extends MenuResource {
  readonly url: string;
  readonly open: 'same-tab' | 'new-tab';
}
export interface NavigationResources {
  readonly frames: Readonly<Record<string, TrustedFrame>>;
  readonly links: Readonly<Record<string, TrustedLink>>;
  readonly frameOrigins: readonly string[];
}
const empty: Readonly<Record<string, never>> = Object.freeze(Object.create(null));
export const EMPTY_NAVIGATION_RESOURCES: NavigationResources = Object.freeze({ frames: empty, links: empty, frameOrigins: Object.freeze([]) });
const idPattern = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

function record(value: unknown, keys?: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value) || (keys && Object.keys(value).some(k => !keys.includes(k))))
    throw new Error('Invalid navigation resource configuration');
  return value as Record<string, unknown>;
}
function boolean(value: unknown) {
  if (value !== undefined && typeof value !== 'boolean') throw new Error('Invalid navigation resource switch');
  return value === true;
}
function allowed(url: URL, origin: string) {
  return (url.protocol === 'https:' || (url.protocol === 'http:' && url.origin === origin)) && !url.username && !url.password;
}
function urlFor(value: unknown, base: URL, origins: readonly string[]) {
  if (typeof value !== 'string' || !value || value.length > 2048 || value.startsWith('//') || /[\\\x00-\x20\x7f]/.test(value))
    throw new Error('Invalid navigation URL');
  const url=new URL(value,base);
  if (!allowed(url,base.origin) || !origins.includes(url.origin)) throw new Error('Untrusted navigation origin');
  return url;
}
function meta(id: string, item: Record<string, unknown>): MenuResource {
  if (!idPattern.test(id) || typeof item.label !== 'string' || !item.label.trim() || item.label.length > 80 ||
      (item.icon !== undefined && (typeof item.icon !== 'string' || !idPattern.test(item.icon))))
    throw new Error('Invalid navigation resource metadata');
  return { id, label:item.label.trim(), ...(typeof item.icon === 'string' ? {icon:item.icon} : {}), menu:boolean(item.menu) };
}

/** Deployment-only trusted URL registry. Menu data carries IDs, not URLs. */
export function parseNavigationResources(raw: unknown, appBaseURL: string): NavigationResources {
  if (raw === undefined) return EMPTY_NAVIGATION_RESOURCES;
  const input=record(raw,['allowedOrigins','frames','links']), base=new URL(appBaseURL);
  const originsRaw=input.allowedOrigins??[];
  if (!Array.isArray(originsRaw) || originsRaw.length>32) throw new Error('Invalid navigation origins');
  const origins=originsRaw.map(v=>{
    if(typeof v!=='string') throw new Error('Invalid navigation origin');
    const u=new URL(v);
    if(!allowed(u,base.origin)||u.pathname!=='/'||u.search||u.hash) throw new Error('Expected exact navigation origin');
    return u.origin;
  });
  const framesRaw=Object.entries(record(input.frames??{}));
  const linksRaw=Object.entries(record(input.links??{}));
  if(framesRaw.length+linksRaw.length>64) throw new Error('Too many navigation resources');
  const frames: Record<string,TrustedFrame>=Object.create(null), links: Record<string,TrustedLink>=Object.create(null);
  for(const [id,value] of linksRaw){
    const item=record(value,['label','icon','menu','url','open']);
    const open=item.open??'new-tab';
    if(open!=='same-tab'&&open!=='new-tab') throw new Error('Invalid external link open mode');
    links[id]=Object.freeze({...meta(id,item),url:urlFor(item.url,base,origins).href,open});
  }
  const frameOrigins=new Set<string>();
  for(const [id,value] of framesRaw){
    const item=record(value,['label','icon','menu','url','allowScripts','allowForms','fallbackLinkId']);
    if(item.fallbackLinkId!==undefined&&(typeof item.fallbackLinkId!=='string'||!Object.hasOwn(links,item.fallbackLinkId)))
      throw new Error('Unregistered navigation fallback link');
    const url=urlFor(item.url,base,origins);
    frameOrigins.add(url.origin);
    // No same-origin, popup, top-navigation, download or other sandbox privileges.
    const sandbox=[boolean(item.allowScripts)?'allow-scripts':'',boolean(item.allowForms)?'allow-forms':''].filter(Boolean).join(' ');
    frames[id]=Object.freeze({...meta(id,item),url:url.href,sandbox,
      ...(typeof item.fallbackLinkId==='string'?{fallbackLinkId:item.fallbackLinkId}:{})});
  }
  return Object.freeze({frames:Object.freeze(frames),links:Object.freeze(links),frameOrigins:Object.freeze([...frameOrigins])});
}
