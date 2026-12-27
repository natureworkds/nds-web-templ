import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AccessContractError, createAccessRuntime, createTrustedPageRegistry, normalizeAccessSnapshot,
  type AccessSnapshot, type AuthAdapter, type MenuNode, type TrustedTarget
} from '@nds/access';

const entries: readonly TrustedTarget[] = [
  { kind: 'page', pageKey: 'dashboard', routeName: 'home' },
  { kind: 'page', pageKey: 'map.detail', routeName: 'asset-detail', pluginId: 'gis' },
  { kind: 'iframe', resourceId: 'ops.monitor' },
  { kind: 'external', linkId: 'help' }
];
const registry = createTrustedPageRegistry(entries);
const sample = (): AccessSnapshot => ({
  userId: 'alice', tenantId: 'tenant-1', revision: 'r1', permissions: ['map:read', 'map:admin'],
  routeGrants: [
    { kind: 'page', pageKey: 'dashboard' },
    { kind: 'page', pageKey: 'map.detail' },
    { kind: 'iframe', resourceId: 'ops.monitor' },
    { kind: 'external', linkId: 'help' }
  ],
  menus: [
    { kind: 'group', key: 'work', label: '工作台', children: [
      { kind: 'leaf', key: 'dashboard', label: '仪表盘', target: { kind: 'page', pageKey: 'dashboard' } },
      { kind: 'leaf', key: 'monitor', label: '监测', target: { kind: 'iframe', resourceId: 'ops.monitor' } }
    ] },
    { kind: 'leaf', key: 'help', label: '帮助', target: { kind: 'external', linkId: 'help' } }
  ]
});
function adapter(load: AuthAdapter['load'], logout: AuthAdapter['logout'] = async () => {}): AuthAdapter {
  return { load, logout };
}
function defer<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((a,b) => { resolve=a; reject=b; });
  return { promise, resolve, reject };
}

test('registry rejects duplicate frontend keys, route aliases and executable/url fields', () => {
  assert.throws(() => createTrustedPageRegistry([...entries, entries[0]]), AccessContractError);
  assert.throws(() => createTrustedPageRegistry([...entries, { kind:'page',pageKey:'other',routeName:'home' }]), AccessContractError);
  assert.throws(() => createTrustedPageRegistry([{ kind:'external',linkId:'help',url:'https://bad.invalid' }] as never), AccessContractError);
  assert.throws(() => createTrustedPageRegistry([{ kind:'page',pageKey:'malicious',routeName:'home',component:'https://bad.invalid/code.js' }] as never), AccessContractError);
  assert.equal(registry.pageKeyForRoute('asset-detail'), 'map.detail');
  assert.equal(registry.resolve({kind:'page',pageKey:'unknown'}), undefined);
  assert.equal(registry.resolve({kind:'external',linkId:'help',url:'https://bad.invalid'} as never), undefined);
});

test('snapshot is detached and recursively immutable; trusted frontend owns route name and resource mapping', () => {
  const input = sample();
  const snapshot = normalizeAccessSnapshot(input, registry);
  assert.notEqual(snapshot, input);
  assert.notEqual(snapshot.menus, input.menus);
  assert.ok(Object.isFrozen(snapshot));
  assert.ok(Object.isFrozen(snapshot.routeGrants[0]));
  assert.ok(Object.isFrozen(snapshot.permissions));
  const group = snapshot.menus[0];
  assert.equal(group.kind, 'group');
  if (group.kind !== 'group') return;
  assert.ok(Object.isFrozen(group.children));
  assert.ok(Object.isFrozen(group.children[0]));
  const leaf=group.children[0];
  assert.equal(leaf.kind,'leaf');
  if (leaf.kind === 'leaf') assert.ok(Object.isFrozen(leaf.target));
  (input.permissions as string[]).push('untrusted');
  (input.routeGrants[0] as {pageKey:string}).pageKey='untrusted';
  assert.deepEqual(snapshot.permissions,['map:read','map:admin']);
  assert.deepEqual(snapshot.routeGrants[0], {kind:'page',pageKey:'dashboard'});
  assert.deepEqual(registry.resolve({kind:'page',pageKey:'map.detail'}), {kind:'page',pageKey:'map.detail',routeName:'asset-detail',pluginId:'gis'});
});

test('unknown, duplicated, conflicting, unauthorized, malformed and executable grants fail closed', () => {
  const cases: unknown[] = [
    { ...sample(), routeGrants:[{kind:'page',pageKey:'unknown'}] },
    { ...sample(), routeGrants:[{kind:'iframe',resourceId:'unknown'}] },
    { ...sample(), routeGrants:[{kind:'external',linkId:'unknown'}] },
    { ...sample(), routeGrants:[...sample().routeGrants,sample().routeGrants[0]] },
    { ...sample(), routeGrants:[{kind:'page',pageKey:'dashboard',path:'/admin'}] },
    { ...sample(), routeGrants:[{kind:'iframe',resourceId:'ops.monitor',url:'javascript:alert(1)'}] },
    { ...sample(), routeGrants:[{kind:'external',linkId:'help',url:'https://bad.invalid'}] },
    { ...sample(), routeGrants:[] },
    { ...sample(), menus:[...sample().menus,sample().menus[0]] },
    { ...sample(), menus:[{kind:'leaf',key:'evil',label:'a',target:{kind:'page',pageKey:'dashboard'},children:[]}] },
    { ...sample(), menus:[{kind:'leaf',key:'evil',label:'a',target:{kind:'page',pageKey:'dashboard'},component:'https://bad.invalid/p.js'}] },
    { ...sample(), menus:[{kind:'leaf',key:'evil',label:'a',target:{kind:'page',pageKey:'dashboard'},icon:'https://bad.invalid/icon.svg'}] },
    { ...sample(), permissions:['map:read','*'] },
    { ...sample(), permissions:['map:read','map:read'] },
    { ...sample(), permissions:[, 'map:read'] },
    { ...sample(), permissions:Object.defineProperty(['map:read'], '0', { get(){throw Error('not executed');} }) },
    { ...sample(), permissions:Object.assign(['map:read'], { map:()=>[] }) },
    { ...sample(), permissions:Object.setPrototypeOf(['map:read'], null) },
    Object.defineProperty(sample(), 'revision', { get(){throw Error('not executed');} }),
    { ...sample(), userId:'' },
    { ...sample(), tenantId:'https://evil.invalid' },
    { ...sample(), revision:null },
    { ...sample(), token:'not accepted' },
    null,
    []
  ];
  let cyclic: MenuNode;
  cyclic={kind:'group',key:'cycle',label:'cycle',children:[]};
  (cyclic.children as MenuNode[]).push(cyclic);
  cases.push({...sample(),menus:[cyclic]});
  let deep: MenuNode = {kind:'group',key:'last',label:'last',children:[]};
  for(let i=0;i<33;i++) deep={kind:'group',key:'level'+i,label:'level',children:[deep]};
  cases.push({...sample(),menus:[deep]});
  for (const value of cases) assert.throws(() => normalizeAccessSnapshot(value,registry), AccessContractError);
});

test('two independently shaped mock IAM adapters normalize the same contract; hidden direct grant stays independent', async () => {
  const iamA = { uid:'alice', tenant:'tenant-1', rights:['map:read','map:admin'], pages:['dashboard','map.detail'], version:'1' };
  const iamB = { subject:{id:'bob',org:'tenant-2'}, entitlements:{'map:read':true,'map:admin':false}, functions:[{ref:'dashboard',show:true}], etag:'2' };
  const a = adapter(async () => ({
    userId:iamA.uid,tenantId:iamA.tenant,revision:iamA.version,permissions:iamA.rights,
    routeGrants:iamA.pages.map(pageKey=>({kind:'page',pageKey})),
    menus:[{kind:'leaf',key:'home',label:'首页',target:{kind:'page',pageKey:'dashboard'}}]
  }));
  const b = adapter(async () => ({
    userId:iamB.subject.id,tenantId:iamB.subject.org,revision:iamB.etag,
    permissions:Object.entries(iamB.entitlements).filter(([,enabled])=>enabled).map(([key])=>key),
    routeGrants:iamB.functions.map(f=>({kind:'page',pageKey:f.ref})),
    menus:iamB.functions.filter(f=>f.show).map(f=>({kind:'leaf',key:f.ref,label:'首页',target:{kind:'page',pageKey:f.ref}}))
  }));
  const runtime=createAccessRuntime(registry,a);
  assert.equal(runtime.can('map:read'),false);
  await runtime.refresh();
  assert.equal(runtime.can('map:admin'),true);
  assert.equal(runtime.can('map'),false);
  assert.equal(runtime.can('map:*'),false);
  assert.deepEqual(runtime.resolve({kind:'page',pageKey:'map.detail'}),registry.resolve({kind:'page',pageKey:'map.detail'}));
  assert.equal(runtime.state.snapshot?.menus.length,1);
  const changed=runtime.replaceAdapter(b);
  assert.equal(runtime.state.status,'loading');
  assert.equal(runtime.can('map:admin'),false);
  assert.equal(runtime.resolve({kind:'page',pageKey:'map.detail'}),undefined);
  await changed;
  assert.equal(runtime.state.snapshot?.tenantId,'tenant-2');
  assert.equal(runtime.state.snapshot?.userId,'bob');
  assert.equal(runtime.can('map:read'),true);
  assert.equal(runtime.can('map:admin'),false);
});

test('refresh aborts old request and stale success or error cannot override newer authorization', async () => {
  const old=defer<AccessSnapshot>();
  const next=defer<AccessSnapshot>();
  let signal: AbortSignal|undefined;
  const runtime=createAccessRuntime(registry,adapter(s=>{signal=s;return old.promise;}));
  const first=runtime.refresh();
  const second=runtime.replaceAdapter(adapter(()=>next.promise));
  assert.equal(signal?.aborted,true);
  next.resolve({...sample(),userId:'bob',tenantId:'tenant-2',permissions:[],routeGrants:[],menus:[]});
  await second;
  old.resolve(sample());
  await first;
  assert.equal(runtime.state.snapshot?.userId,'bob');
  assert.equal(runtime.can('map:admin'),false);
  const late=defer<AccessSnapshot>();
  const stale=runtime.replaceAdapter(adapter(()=>late.promise));
  await runtime.replaceAdapter(adapter(async()=>sample()));
  late.reject(new Error('stale error'));
  await stale;
  assert.equal(runtime.state.status,'ready');
  assert.equal(runtime.can('map:admin'),true);
});

test('same adapter refresh immediately revokes; malformed or failed load never retains old grants', async () => {
  let result: AccessSnapshot = sample();
  let rejection = false;
  const runtime=createAccessRuntime(registry,adapter(async()=>{
    if(rejection) throw new Error('network failure');
    return result;
  }));
  const observed: string[]=[];
  const off=runtime.subscribe(s=>observed.push(s.status+':'+s.epoch));
  runtime.subscribe(()=>{throw new Error('consumer failure');});
  await runtime.refresh();
  assert.equal(runtime.resolve({kind:'iframe',resourceId:'ops.monitor'})?.kind,'iframe');
  result={...sample(),permissions:['map:read']};
  const p=runtime.refresh();
  assert.equal(runtime.can('map:read'),false);
  await p;
  assert.equal(runtime.can('map:admin'),false);
  assert.equal(runtime.can('map:read'),true);
  result={...sample(),routeGrants:[]};
  await runtime.refresh();
  assert.equal(runtime.state.status,'error');
  assert.equal(runtime.state.snapshot,null);
  assert.equal(runtime.can('map:read'),false);
  rejection=true;
  await runtime.refresh();
  assert.equal(runtime.state.status,'error');
  off();
  assert.deepEqual(observed,['loading:1','ready:1','loading:2','ready:2','loading:3','error:3','loading:4','error:4']);
});

test('logout clears before request, aborts stale load, fails closed on server error until explicit reauthentication', async () => {
  const delayed=defer<AccessSnapshot>();
  const loggedOut=defer<void>();
  let requests=0;
  const a=adapter(async()=>++requests===1?sample():delayed.promise,()=>loggedOut.promise);
  const runtime=createAccessRuntime(registry,a);
  await runtime.refresh();
  const stale=runtime.refresh();
  const signingOut=runtime.logout();
  assert.equal(runtime.state.status,'anonymous');
  assert.equal(runtime.resolve({kind:'page',pageKey:'dashboard'}),undefined);
  assert.equal(runtime.can('map:admin'),false);
  delayed.resolve(sample());
  await stale;
  await runtime.refresh();
  assert.equal(requests,2);
  loggedOut.reject(new Error('logout network failure'));
  await assert.rejects(signingOut);
  await runtime.refresh();
  assert.equal(runtime.state.status,'anonymous');
  assert.equal(requests,2);
  await runtime.replaceAdapter(adapter(async()=>sample()));
  assert.equal(runtime.state.status,'ready');
});

test('new session can replace a pending logout without being cleared by its late response', async () => {
  const prev=defer<void>();
  const runtime=createAccessRuntime(registry,adapter(async()=>sample(),()=>prev.promise));
  await runtime.refresh();
  const old=runtime.logout();
  await runtime.replaceAdapter(adapter(async()=>({...sample(),userId:'bob',tenantId:'tenant-2',permissions:[]})));
  prev.resolve();
  await old;
  assert.equal(runtime.state.snapshot?.userId,'bob');
  assert.equal(runtime.can('map:admin'),false);
});

test('reentrant observer cannot publish stale permission or reattach stale pending controller', async () => {
  const later=defer<AccessSnapshot>();
  let firstCalls=0;
  const runtime=createAccessRuntime(registry,adapter(async()=>{firstCalls++;return sample();}));
  let replacement: Promise<unknown>|undefined;
  runtime.subscribe(s=>{
    if(s.status==='loading'&&s.epoch===1) replacement=runtime.replaceAdapter(adapter(()=>later.promise));
  });
  const states:number[]=[];
  runtime.subscribe(s=>states.push(s.epoch));
  await runtime.refresh();
  assert.equal(firstCalls,0);
  later.resolve({...sample(),userId:'bob',permissions:[]});
  await replacement;
  assert.deepEqual(states,[2,2]);
  assert.equal(runtime.state.snapshot?.userId,'bob');
  assert.equal(runtime.can('map:admin'),false);
});

test('dispose revokes and aborts locally without logging out upstream; dead runtime cannot reauthorize',async()=>{
  const response=defer<AccessSnapshot>();let logoutCalls=0;let signal:AbortSignal|undefined;
  const runtime=createAccessRuntime(registry,adapter(s=>{signal=s;return response.promise;},async()=>{logoutCalls++;}));
  const pending=runtime.refresh();
  runtime.dispose();
  assert.equal(signal?.aborted,true);
  response.resolve(sample());
  await pending;
  await runtime.replaceAdapter(adapter(async()=>sample()));
  await runtime.refresh();
  await runtime.logout();
  assert.equal(runtime.state.status,'anonymous');
  assert.equal(runtime.can('map:admin'),false);
  assert.equal(logoutCalls,0);
});
