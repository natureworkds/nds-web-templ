import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Router } from 'vue-router';
import type { NdsPlugin } from '@nds/plugin-sdk';
import { parseNavigationResources, EMPTY_NAVIGATION_RESOURCES } from '../../src/config/navigation-resources.ts';
import { createHostNavigator, resourceMenuItems, currentFrame, embeddedPath, frameMenuKey } from '../../src/router/host-navigation.ts';
import { EMBEDDED_ROUTE_NAME } from '../../src/router/modules/paths.ts';
import { runPluginPreflight } from '../../packages/platform-runtime/src/plugins/preflight.ts';

const base='http://127.0.0.1:8080/portal/';
const raw=()=>({
  allowedOrigins:['https://frames.example.test','https://links.example.test','http://127.0.0.1:8080'],
  frames:{gis:{label:'GIS',url:'https://frames.example.test/gis',menu:true,allowScripts:true,fallbackLinkId:'help'}},
  links:{help:{label:'Help',url:'https://links.example.test/help',menu:true,open:'new-tab'},local:{label:'Local',url:'help/',open:'same-tab'}}
});

test('Navigation resources default empty, exact-origin registry and stable ID-only menu',()=>{
  assert.equal(parseNavigationResources(undefined,base),EMPTY_NAVIGATION_RESOURCES);
  const resources=parseNavigationResources(raw(),base);
  assert.equal(resources.frames.gis.sandbox,'allow-scripts');
  assert.deepEqual(resources.frameOrigins,['https://frames.example.test']);
  assert.equal(resources.links.local.url,'http://127.0.0.1:8080/portal/help/');
  assert.ok(Object.isFrozen(resources)&&Object.isFrozen(resources.frames.gis));
  const group=resourceMenuItems(resources)[0];
  assert.deepEqual(group.children?.map(i=>i.target),[
    {type:'iframe',resourceId:'gis'},{type:'external',linkId:'help',open:'new-tab'}
  ]);
  assert.equal(frameMenuKey('gis'),'frame:gis');
  assert.equal(embeddedPath('gis'),'/_nds/embedded/gis');
  assert.equal(currentFrame(resources,EMBEDDED_ROUTE_NAME,'gis'),resources.frames.gis);
  assert.equal(currentFrame(resources,EMBEDDED_ROUTE_NAME,'not-found'),undefined);
});
test('Navigation registry rejects arbitrary URLs, origin/credential/path tricks and unsupported sandbox privileges',()=>{
  const r=raw(), frame=r.frames.gis, link=r.links.help;
  const invalid=[
    {...r,allowedOrigins:['https://frames.example.test/path']},
    {...r,frames:{gis:{...frame,url:'javascript:alert(1)'}}},
    {...r,frames:{gis:{...frame,url:'https://u:p@frames.example.test/gis'}}},
    {...r,frames:{gis:{...frame,url:'https://untrusted.example.test/frame'}}},
    {...r,frames:{gis:{...frame,url:'//frames.example.test/gis'}}},
    {...r,frames:{gis:{...frame,url:'https://frames.example.test/\nfoo'}}},
    {...r,allowedOrigins:['http://frames.example.test'],frames:{gis:{...frame,url:'http://frames.example.test/frame'}}},
    {...r,frames:{'../bad':frame}},
    {...r,frames:{gis:{...frame,allowSameOrigin:true}}},
    {...r,frames:{gis:{...frame,allowScripts:'true'}}},
    {...r,frames:{gis:{...frame,fallbackLinkId:'missing'}}},
    {...r,links:{help:{...link,open:'popup'}}},
    {...r,links:{help:{...link,url:'data:text/html,hello'}}}
  ];
  for(const policy of invalid)assert.throws(()=>parseNavigationResources(policy,base));
});
test('Host navigator routes registered iframe IDs internally, rejects unknown and invalid targets without side effect',async()=>{
  const resources=parseNavigationResources(raw(),base);
  const pushed:string[]=[];
  const router={push:async(p:string)=>{pushed.push(p);},currentRoute:{value:{fullPath:'/'}}} as unknown as Router;
  const navigate=createHostNavigator(router,resources);
  assert.equal(await navigate({type:'route',path:'/workspace/detail/42'}),true);
  assert.equal(await navigate({type:'iframe',resourceId:'gis'}),true);
  assert.equal(await navigate({type:'iframe',resourceId:'unknown'}),false);
  assert.equal(await navigate({type:'route',path:'//untrusted.example'}),false);
  assert.equal(await navigate({type:'external',linkId:'unknown',open:'new-tab'}),false);
  assert.equal(await navigate({type:'external',linkId:'help',open:'same-tab'}),false);
  assert.deepEqual(pushed,['/workspace/detail/42','/_nds/embedded/gis']);
});
test('Plugins cannot claim host navigation namespace through routes or aliases',()=>{
  const router={getRoutes:()=>[]} as unknown as Router;
  const ownership={routeNameOwners:new Map(),routePathOwners:new Map(),actionOwners:new Map(),blockOwners:new Map(),slotOwners:new Map(),hostCapabilities:[]};
  for(const route of [{path:'/_nds/embedded/gis'},{path:'/_NDS/embedded/gis'},{path:'/ok',alias:'/_nds/embedded/gis'}]){
    const plugin={id:'demo',routes:[{...route,component:{}}]} as unknown as NdsPlugin;
    assert.throws(()=>runPluginPreflight(plugin,router,ownership),/reserved host navigation/);
  }
  const plugin={id:'ok',routes:[{path:'/business/gis',component:{}}]} as unknown as NdsPlugin;
  assert.equal(runPluginPreflight(plugin,router,ownership).length,1);
});
