import assert from 'node:assert/strict';
import test from 'node:test';
import { z } from 'zod';
import { createMockPluginContext } from '@nds/plugin-sdk/testing';
import { createActionDispatcher, createConfirmationStore, createContextHub, createBlockRegistry, createPluginHost, type SessionAuthorization } from '@nds/platform-runtime';
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { createRouter, createMemoryHistory } from 'vue-router';

function sessions(permissions:string[]=[]){
  let controller=new AbortController();
  let current:SessionAuthorization|null={userId:'alice',tenantId:'one',epoch:1,permissions,signal:controller.signal};
  return {
    get:()=>current,
    switch(perms:string[],tenant='one',userId='alice'){
      controller.abort();controller=new AbortController();
      current={userId,tenantId:tenant,epoch:(current?.epoch??1)+1,permissions:perms,signal:controller.signal};
    },
    logout(){controller.abort();current=null;}
  };
}
const ctx=createMockPluginContext().ctx;
const deferred=()=>{let release!:()=>void;const promise=new Promise<void>(resolve=>release=resolve);return {promise,release};};
test('managed actions default deny, declared permissions, caller identity and AI capability',async()=>{
  const s=sessions(), dispatcher=createActionDispatcher({getAuthorization:s.get});
  let executions=0;
  dispatcher.registerAction({name:'asset.read',description:'test',risk:'read',inputSchema:z.string(),handler:()=>++executions},'asset','one',ctx);
  dispatcher.registerAction({name:'asset.edit',description:'test',risk:'write',permissions:['asset:edit'],inputSchema:z.string(),handler:()=>++executions},'asset','one',ctx);
  const invoke=(name:string,userId?:string)=>dispatcher.dispatchDynamic(name,'x',z.number(),{userId});
  await assert.rejects(invoke('asset.read'),/Missing permissions/);
  s.switch(['action:asset.read']);
  assert.equal(await invoke('asset.read'),1);
  await assert.rejects(invoke('asset.read','bob'),/user mismatch/);
  await assert.rejects(invoke('asset.edit'),/Missing permissions/);
  await assert.rejects(dispatcher.requestAiAction('asset.read','x'),/Missing AI permission/);
  s.switch(['asset:edit','action:asset.read','ai:open']);
  assert.equal(await invoke('asset.edit'),2);
  assert.equal((await dispatcher.requestAiAction('asset.read','x')).status,'executed');
  s.logout();
  await assert.rejects(invoke('asset.read'),/session unavailable/);
  assert.equal(executions,3);
});
test('idempotency is scoped to tenant and epoch and stale results cannot replay',async()=>{
  const perms=['action:asset.read'];
  const s=sessions(perms),dispatcher=createActionDispatcher({getAuthorization:s.get});
  let executions=0;
  const gate=deferred(),started=deferred();
  dispatcher.registerAction({name:'asset.read',description:'test',risk:'read',idempotent:true,inputSchema:z.string(),handler:async(input)=>{
    const count=++executions;
    if(input==='slow'){started.release();await gate.promise;}
    return count;
  }},'asset','one',ctx);
  const call=(input:string)=>dispatcher.dispatchDynamic('asset.read',input,z.number(),{callId:'same'});
  assert.equal(await call('x'),1);
  assert.equal(await call('x'),1);
  await assert.rejects(call('different'),/Idempotency conflict/);
  s.switch(perms,'two');
  assert.equal(await call('x'),2);
  s.switch(perms,'two');
  const old=call('slow');const rejected=assert.rejects(old,/session changed/);
  await started.promise;
  s.switch(perms,'three');
  dispatcher.revokeAuthorization();
  assert.equal(await call('x'),4);
  gate.release();await rejected;
  assert.equal(await call('x'),4);
  assert.equal(dispatcher.getInFlightCount(),0);
});
test('confirmations are host-principal, tenant and epoch scoped independently of reactive revocation',async()=>{
  const perms=['asset:reset','ai:open'];const s=sessions(perms),d=createActionDispatcher({getAuthorization:s.get});
  let executions=0;
  d.registerAction({name:'asset.reset',description:'test',risk:'dangerous',allowedCallers:['ai'],permissions:['asset:reset'],inputSchema:z.string(),handler:()=>++executions},'asset','one',ctx);
  const ticket=async()=>{const req=await d.requestAiAction('asset.reset','x');assert.equal(req.status,'requires_confirmation');return req.ticket.ticketId;};
  const confirm=(ticketId:string,userId?:string)=>d.confirmAndExecute(ticketId,{userId,action:'asset.reset',input:'x'});
  const first=await ticket();
  await assert.rejects(confirm(first,'bob'),/user mismatch/);
  s.switch(perms,'two');
  await assert.rejects(confirm(first),/session mismatch/);
  const second=await ticket();s.switch(perms,'two');
  await assert.rejects(confirm(second),/session mismatch/);
  const third=await ticket();assert.equal(await confirm(third),1);
  await assert.rejects(confirm(third),/already consumed/);
});
test('late action context cannot acquire a new session service or dispatch after revocation',async()=>{
  const s=sessions(['action:asset.read']),d=createActionDispatcher({getAuthorization:s.get});
  const started=deferred(),gate=deferred();
  let accessed=0;
  const serviceCtx={...ctx,getRequestClient:()=>{accessed++;return {} as never;}};
  d.registerAction({name:'asset.read',description:'test',risk:'read',inputSchema:z.string(),handler:async(_input,c)=>{
    started.release();await gate.promise;c.getRequestClient('api');return 1;
  }},'asset','one',serviceCtx);
  const pending=d.dispatchDynamic('asset.read','x',z.number());const rejected=assert.rejects(pending,/session changed/);
  await started.promise;s.switch(['action:asset.read'],'two');gate.release();await rejected;assert.equal(accessed,0);
});
test('managed context and blocks require exact grants and discard old provider results',async()=>{
  const s=sessions(['context:asset.context','block:asset.card']),hub=createContextHub(s.get),blocks=createBlockRegistry(s.get);
  const started=deferred(),gate=deferred();
  hub.registerProvider({id:'asset.context',async getContext(){started.release();await gate.promise;return {data:'old-tenant',accessToken:'private'};}},'asset','one',ctx);
  hub.registerProvider({id:'secret.context',getContext:()=>({secret:'not allowed'})},'secret','two',ctx);
  blocks.registerBlock({type:'asset.card',title:'card',description:'card',propsSchema:z.object({}),component:{},allowedActions:['asset.read']},'asset','one');
  assert.deepEqual(hub.listProviders(),['asset.context']);assert.equal(blocks.canAccessBlock('asset.card','one'),true);
  assert.equal(blocks.canTriggerAction('asset.card','asset.read'),true);
  assert.equal(blocks.canTriggerAction('asset.card','asset.write'),false);
  const pending=hub.collectContext();await started.promise;
  s.switch([],'two');gate.release();assert.deepEqual((await pending).items,{});
  assert.deepEqual(hub.listProviders(),[]);assert.equal(blocks.canAccessBlock('asset.card'),false);
  assert.equal(blocks.canTriggerAction('asset.card','asset.read'),false);
});
test('managed plugin load denies before network, staged install fails closed and unload requires grant',async()=>{
  const s=sessions(),Dummy={template:'<div />'},router=createRouter({history:createMemoryHistory(),routes:[{name:'home',path:'/',component:Dummy}]});
  const pinia=createPinia(),app=createApp(Dummy);app.use(pinia);
  const host=createPluginHost({app,pinia,router,getAuthorization:s.get,allowedOrigins:['https://plugins.example.test']});
  await assert.rejects(host.loadRemoteManifest('https://plugins.example.test/manifest.json'),/Missing plugin load permission/);
  let disposed=0;
  await assert.rejects(host.installPlugin({id:'staged',version:'1.0.0',install(c){c.onDispose(()=>disposed++);}},{admit:(()=>{let count=0;return()=>{if(++count>1)throw new Error('stale');};})()}),/stale/);
  assert.equal(disposed,1);assert.equal(host.activeMap.has('staged'),false);
  await host.installPlugin({id:'asset',version:'1.0.0'});
  assert.deepEqual(await host.unloadPlugin('asset'),{unloaded:false,reason:'permission_denied'});
  s.switch(['plugin:unload:asset']);assert.equal((await host.unloadPlugin('asset')).unloaded,true);
});

test('managed retained remote install context revoked on tenant change even with same load grants',async()=>{
  const perms=['plugin:load','plugin:load:asset'],s=sessions(perms);
  const Dummy={template:'<div />'},app=createApp(Dummy),pinia=createPinia(),router=createRouter({history:createMemoryHistory(),routes:[{name:'home',path:'/',component:Dummy}]});
  app.use(pinia);let reads=0,disposed=0,acquire:()=>unknown=()=>null;
  const host=createPluginHost({app,pinia,router,getAuthorization:s.get,getServiceClient:()=>++reads});
  await host.installPlugin({id:'asset',version:'1.0.0',install(ctx){acquire=()=>ctx.getRequestClient('api');ctx.onDispose(()=>disposed++);}},
    {remotePrincipal:JSON.stringify(['alice','one'])});
  assert.equal(acquire(),1);
  s.switch(perms,'two');
  assert.throws(acquire,/authorization changed/);
  host.reconcileRemoteAuthorization();
  assert.equal(host.activeMap.has('asset'),false);assert.equal(disposed,1);
  assert.throws(acquire,/instance is inactive/);assert.equal(reads,1);
});

test('confirmation display never exposes sensitive input or private canonical parameters',()=>{
  const store=createConfirmationStore(),input={asset:'A',accessToken:'synthetic-private-token',nested:{password:'synthetic-password'}};
  const ticket=store.issueTicket({userId:'alice',action:'asset.reset',ownerId:'asset',instanceId:'one',callId:'c',input,authorizationKey:'session-hidden'});
  assert.match(ticket.inputPreview,/REDACTED/);
  assert.ok(!JSON.stringify(ticket).includes('synthetic-private-token'));
  assert.ok(!JSON.stringify(store.getTicket(ticket.ticketId)).includes('synthetic-password'));
  assert.ok(!JSON.stringify(store.getTicket(ticket.ticketId)).includes('session-hidden'));
  assert.throws(()=>store.consumeTicket(ticket.ticketId,{userId:'alice',authorizationKey:'session-hidden',action:'asset.reset',input:{...input,asset:'B'}}),/paramsHash mismatch/);
  assert.equal(store.consumeTicket(ticket.ticketId,{userId:'alice',authorizationKey:'session-hidden',action:'asset.reset',input}).callId,'c');
});
