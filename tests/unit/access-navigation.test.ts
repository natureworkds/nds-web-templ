import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import { defineNdsPlugin } from '@nds/plugin-sdk';
import { createPluginHost } from '@nds/platform-runtime';
import { createAccessRuntime, type AccessSnapshot } from '@nds/access';
import { parseAccessConfig } from '../../src/config/access';
import { parseNavigationResources } from '../../src/config/navigation-resources';
import { createAccessCatalog } from '../../src/router/access-catalog';
import { isRouteAuthorized, projectAuthorizedMenus, resolvePage, isTabAuthorized } from '../../src/router/access-navigation';
import { createDemoAccessAdapter } from '../../src/router/access-demo';
const component={};
const resources=parseNavigationResources({allowedOrigins:['http://127.0.0.1:8080'],frames:{gis:{label:'GIS',url:'/frame',menu:true}},links:{help:{label:'Help',url:'/help',menu:true}}},'http://127.0.0.1:8080/');
const makeRouter=()=>createRouter({history:createMemoryHistory(),routes:[
  {path:'/dashboard/base',name:'dashboard-base',component,meta:{title:'仪表盘',group:'dashboard',shell:'admin'}},
  {path:'/workspace/detail/:id',name:'workspace-detail',component,meta:{title:'详情',hidden:true,shell:'admin'}},
  {path:'/screen/command',name:'screen-command',component,meta:{shell:'screen'}},
  {path:'/_nds/custom/portal',name:'local-portal-demo',component,meta:{shell:'blank',shellId:'portal'}},
  {path:'/_nds/embedded/:resourceId',name:'nds-embedded-resource',component,meta:{shell:'admin',hidden:true}},
  {path:'/_nds/access-denied',name:'nds-access-denied',component,meta:{shell:'blank'}},
  {path:'/:pathMatch(.*)*',name:'not-found',component,meta:{shell:'blank'}}
]});
const snapshot=():AccessSnapshot=>({
  userId:'alice',tenantId:'one',revision:'r1',permissions:['map:read'],
  menus:[{kind:'group',key:'main',label:'新模块',children:[{kind:'leaf',key:'new-dashboard',label:'首页',target:{kind:'page',pageKey:'dashboard-base'}}]}],
  routeGrants:[{kind:'page',pageKey:'dashboard-base'},{kind:'page',pageKey:'workspace-detail'}]
});

test('deployment config grants nothing unless demo is explicit or a non-anonymous managed source is configured',()=>{
  const origins=[{tag:'api'},{tag:'public',allowAnonymous:true}];
  assert.deepEqual(parseAccessConfig(undefined,origins),{mode:'disabled'});
  assert.deepEqual(parseAccessConfig({mode:'demo'},origins),{mode:'demo'});
  assert.deepEqual(parseAccessConfig({mode:'managed',origin:'api',snapshotPath:'/access/snapshot',logoutPath:'/access/logout'},origins),
    {mode:'managed',origin:'api',snapshotPath:'/access/snapshot',logoutPath:'/access/logout'});
  for(const cfg of [
    {mode:'demo',permissions:['map:admin']},
    {mode:'managed',origin:'public',snapshotPath:'/access/snapshot',logoutPath:'/access/logout'},
    {mode:'managed',origin:'api',snapshotPath:'//evil.invalid',logoutPath:'/access/logout'},
    {mode:'managed',origin:'api',snapshotPath:'https://evil.invalid',logoutPath:'/access/logout'},
    {mode:'managed',origin:'api',snapshotPath:'/access/../x',logoutPath:'/access/logout'},
    {mode:'managed',origin:'api',snapshotPath:'/access?token=x',logoutPath:'/access/logout'}
  ])assert.throws(()=>parseAccessConfig(cfg,origins));
});

test('authorized menu labels/keys and grouping are IAM data; protected direct routes and iframe/external are independent',async()=>{
  const router=makeRouter(),catalog=createAccessCatalog(router,resources);
  const access=createAccessRuntime(catalog.registry,{load:async()=>snapshot(),logout:async()=>{}});
  const check=(p:string)=>isRouteAuthorized(router.resolve(p),catalog,access.resolve);
  assert.equal(check('/dashboard/base'),false);
  await access.refresh();
  assert.equal(check('/dashboard/base'),true);
  assert.equal(check('/workspace/detail/42'),true,'hidden detail independently granted');
  assert.equal(check('/screen/command'),false);
  assert.equal(check('/_nds/custom/portal'),false);
  assert.equal(check('/_nds/embedded/gis'),false);
  assert.equal(check('/_nds/embedded/unknown'),false);
  assert.equal(check('/_nds/access-denied'),true);
  assert.equal(check('/missing'),true,'public not-found contains no protected business data');
  assert.equal(access.resolve({kind:'external',linkId:'help'}),undefined);
  assert.deepEqual(projectAuthorizedMenus(access.state.snapshot!.menus,catalog,resources,access.resolve),
    [{key:'main',label:'新模块',icon:undefined,children:[{key:'new-dashboard',label:'首页',icon:undefined,target:{type:'route',path:'/dashboard/base'}}]}]);
  await access.replaceAdapter({logout:async()=>{},load:async()=>({...snapshot(),menus:[],routeGrants:[{kind:'iframe',resourceId:'gis'},{kind:'external',linkId:'help'}]})});
  assert.equal(check('/dashboard/base'),false);
  assert.equal(check('/_nds/embedded/gis'),true);
  assert.equal(access.resolve({kind:'external',linkId:'help'})?.kind,'external');
  assert.deepEqual(projectAuthorizedMenus(access.state.snapshot!.menus,catalog,resources,access.resolve),[]);
  const nonAdmin={...snapshot(),routeGrants:[pageGrant('screen-command'),pageGrant('local-portal-demo')],menus:[
    {kind:'leaf' as const,key:'screen',label:'大屏',target:pageGrant('screen-command')},
    {kind:'leaf' as const,key:'portal',label:'门户',target:pageGrant('local-portal-demo')}
  ]};
  function pageGrant(pageKey:string){return {kind:'page' as const,pageKey};}
  await access.replaceAdapter({logout:async()=>{},load:async()=>nonAdmin});
  const projected=projectAuthorizedMenus(access.state.snapshot!.menus,catalog,resources,access.resolve);
  assert.deepEqual(projected.map(m=>m.target),[{type:'route',path:'/screen/command'},{type:'route',path:'/_nds/custom/portal'}]);
  assert.equal(check('/screen/command'),true);
  assert.equal(check('/_nds/custom/portal'),true);
  assert.equal(isTabAuthorized({path:'/dashboard/base',name:'dashboard-base'},router,r=>isRouteAuthorized(r,catalog,access.resolve),access.resolve),false);
  assert.equal(isTabAuthorized({path:'/_nds/embedded/gis',name:'frame:gis'},router,r=>isRouteAuthorized(r,catalog,access.resolve),access.resolve),false);
});

test('demo adapter explicitly supplies synthetic grants even for guest, never operation permissions',async()=>{
  const router=makeRouter(),catalog=createAccessCatalog(router,resources);
  const adapter=createDemoAccessAdapter(catalog,resources,()=>({userId:'',permissions:[],revision:1}));
  const access=createAccessRuntime(catalog.registry,adapter);
  await access.refresh();
  assert.equal(access.state.snapshot?.userId,'guest');
  assert.equal(access.can('map:admin'),false);
  assert.equal(isRouteAuthorized(router.resolve('/workspace/detail/42'),catalog,access.resolve,true),true);
  assert.equal(isRouteAuthorized(router.resolve('/_nds/embedded/missing'),catalog,access.resolve,true),true,'inert missing-resource demo view');
});

test('dynamic plugin route ownership survives revocation; actual registration and direct matching follow current grants',async()=>{
  const router=makeRouter(),catalog=createAccessCatalog(router,resources);
  let input=snapshot();
  const access=createAccessRuntime(catalog.registry,{load:async()=>input,logout:async()=>{}});
  const host=createPluginHost({app:createApp(component),pinia:createPinia(),router,
    canRegisterRoute:name=>!!resolvePage(name,catalog,access.resolve),
    getFallbackRoute:()=>({name:'dashboard-base'})});
  const plugin=defineNdsPlugin({id:'gis',version:'1.0.0',routes:[
    {name:'gis-main',path:'/gis',component,children:[{name:'gis-detail',path:'detail/:id',component}]}
  ]});
  await host.installPlugin(plugin);
  catalog.update([...host.activeMap.values()]);
  await access.refresh();host.syncRouteAccess();
  assert.equal(router.hasRoute('gis-main'),false);
  assert.equal(router.hasRoute('gis-detail'),false);
  assert.equal(isRouteAuthorized(router.resolve('/gis/detail/7'),catalog,access.resolve),false);
  // Claims from denied routes still block collisions.
  await assert.rejects(host.installPlugin(defineNdsPlugin({id:'other',version:'1.0.0',routes:[{name:'gis-detail',path:'/other',component}]})),/conflict/);
  input={...snapshot(),routeGrants:[...snapshot().routeGrants,{kind:'page',pageKey:'gis:gis-main'},{kind:'page',pageKey:'gis:gis-detail'}]};
  await access.refresh();host.syncRouteAccess();
  assert.equal(router.hasRoute('gis-main'),true);
  assert.equal(router.hasRoute('gis-detail'),true);
  assert.equal(isRouteAuthorized(router.resolve('/gis/detail/7'),catalog,access.resolve),true);
  const oldName=router.resolve('/gis/detail/7').name;
  assert.equal(oldName,'gis-detail');
  input={...snapshot(),routeGrants:[...snapshot().routeGrants,{kind:'page',pageKey:'gis:gis-detail'}]};
  await access.refresh();host.syncRouteAccess();
  assert.equal(router.hasRoute('gis-main'),false);
  assert.equal(router.hasRoute('gis-detail'),false,'denied named parent cannot render behind permitted child');
  assert.equal(isRouteAuthorized(router.resolve('/gis/detail/7'),catalog,access.resolve),false);
  await host.unloadPlugin('gis');
  assert.equal(router.hasRoute('gis-main'),false);
  assert.equal(host.activeMap.size,0);
});


test('demo adapter normalizes malformed plugin label/icon to local fallback without invalidating the session',async()=>{
  const router=makeRouter(),catalog=createAccessCatalog(router,resources);
  catalog.update([{pluginId:'asset-icons',normalizedRoutes:[
    {name:'asset-icons.valid',path:'/asset/valid',component,meta:{shell:'admin',title:'Valid',icon:'custom-sensor'}},
    {name:'asset-icons.blocked',path:'/asset/blocked',component,meta:{shell:'admin',title:'bad\nlabel',icon:'https://forbidden.invalid/icon.svg'}}
  ]}]);
  const access=createAccessRuntime(catalog.registry,createDemoAccessAdapter(catalog,resources,()=>({userId:'alice',permissions:['map:read'],revision:1})));
  await access.refresh();
  assert.equal(access.state.status,'ready');
  const group=access.state.snapshot?.menus.find(n=>n.key==='plugins');
  assert.equal(group?.kind,'group');
  if(group?.kind!=='group')return;
  assert.deepEqual(group.children.map(n=>({key:n.key,label:n.label,icon:n.icon})),[
    {key:'asset-icons.valid',label:'Valid',icon:'custom-sensor'},
    {key:'asset-icons.blocked',label:'asset-icons.blocked',icon:'local:fallback'}
  ]);
  assert.ok(access.resolve({kind:'page',pageKey:'asset-icons:asset-icons.blocked'}));
  assert.equal(access.can('map:read'),true);
});
