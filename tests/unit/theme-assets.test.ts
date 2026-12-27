import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { parseAssetPolicy, LOCAL_ASSET_POLICY, createAssetResolver } from '@nds/theme-runtime/assets';

const origin='http://127.0.0.1:8080/portal/';
const png=Uint8Array.from([137,80,78,71,13,10,26,10]);
const digest=createHash('sha256').update(png).digest('hex');
const policy = () => ({
  mode:'hybrid',version:'v1',baseURL:'https://assets.example.test/theme/',
  allowedOrigins:['https://assets.example.test'],timeoutMs:500,
  resources:{'studio.color':{kind:'image',path:'color.png',mime:'image/png',sha256:digest}}
});

test('Asset policy defaults local and resolves exact deployment-relative same-origin paths',()=>{
  assert.deepEqual(parseAssetPolicy(undefined,origin),LOCAL_ASSET_POLICY);
  const local=policy();local.baseURL='theme-resources/';local.allowedOrigins=['http://127.0.0.1:8080'];
  const parsed=parseAssetPolicy(local,origin);
  assert.equal(parsed.mode,'hybrid');
  if(parsed.mode !== 'local') assert.equal(parsed.baseURL,'http://127.0.0.1:8080/portal/theme-resources/');
});

test('Asset policy rejects unknown fields, schemes, credentials, origins, traversal and unverified critical fonts/logo',()=>{
  const invalid: unknown[]=[
    {...policy(), unexpected:true},
    {...policy(), baseURL:'https://user:secret@assets.example.test/theme/'},
    {...policy(), baseURL:'javascript:alert(1)'},
    {...policy(), allowedOrigins:['http://assets.example.test'],baseURL:'http://assets.example.test/'},
    {...policy(), allowedOrigins:['https://assets.example.test/x']},
    {...policy(), allowedOrigins:['https://other.example.test']},
    {...policy(), version:'../v1'},
    {...policy(), baseURL:'https://assets.example.test/%2e%2e/'}
  ];
  for(const bad of ['../color.png','%2e%2e/color.png','https://other.example/x','color.png?x=1','/color.png','a\\b.png']){
    invalid.push({...policy(),resources:{'studio.color':{kind:'image',path:bad,mime:'image/png'}}});
  }
  invalid.push({...policy(),resources:{'font.brand':{kind:'font',path:'text.woff2',mime:'font/woff2'}}});
  invalid.push({...policy(),resources:{'logo.dark':{kind:'image',path:'logo.svg',mime:'image/svg+xml'}}});
  invalid.push({...policy(),resources:{'studio.color':{kind:'font',path:'x.woff2',mime:'font/woff2',sha256:digest}}});
  invalid.push({...policy(),resources:{'studio.color':{kind:'image',path:'x.html',mime:'text/html'}}});
  invalid.push({...policy(),resources:{'studio.color':{kind:'image',path:'x.png',mime:'image/png',maxBytes:99999999}}});
  for(const value of invalid) assert.throws(()=>parseAssetPolicy(value,origin));
});

test('Asset resolver deduplicates exact verified content, omits credentials and revokes its URLs',async()=>{
  const doc={createElement:()=>({src:'',decode:async()=>{}})} as unknown as Document;
  const calls: {url:string,init?:RequestInit}[]=[];
  const resolver=createAssetResolver(parseAssetPolicy(policy(),origin),{
    document:doc,fetch:async(input,init)=>{
      calls.push({url:String(input),init});
      return new Response(png,{headers:{'content-type':'image/png'}});
    }
  });
  const [a,b]=await Promise.all([resolver.image('studio.color'),resolver.image('studio.color')]);
  assert.ok(a&&a.startsWith('blob:'));assert.equal(a,b);
  assert.equal(calls.length,1);
  assert.equal(calls[0].url,'https://assets.example.test/theme/v1/color.png');
  assert.equal(calls[0].init?.credentials,'omit');
  assert.equal(calls[0].init?.redirect,'error');
  assert.equal(calls[0].init?.mode,'cors');
  assert.deepEqual(new Uint8Array(await (await fetch(a)).arrayBuffer()),png);
  assert.equal(await resolver.image('studio.unknown'),null);
  resolver.dispose();
  assert.equal(await resolver.image('studio.color'),null);
  await assert.rejects(fetch(a));
});

test('Invalid digest, bounded bytes and local-only policy return fallback without resource leakage',async()=>{
  const doc={createElement:()=>({src:'',decode:async()=>{}})} as unknown as Document;
  let calls=0;const failures:string[]=[];
  const mock:typeof fetch=async()=>{calls++;return new Response(png,{headers:{'content-type':'image/png'}});};
  const local=createAssetResolver(LOCAL_ASSET_POLICY,{document:doc,fetch:mock});
  assert.equal(await local.image('studio.color'),null);assert.equal(await local.loadBrandFont(),false);assert.equal(calls,0);
  const invalid=policy();invalid.resources['studio.color'].sha256='0'.repeat(64);
  const mismatch=createAssetResolver(parseAssetPolicy(invalid,origin),{document:doc,fetch:mock,onFailure:(id)=>failures.push(id)});
  assert.equal(await mismatch.image('studio.color'),null);assert.equal(calls,1);assert.deepEqual(failures,['studio.color']);
  mismatch.dispose();
  const tooLarge={...policy(),resources:{'studio.color':{kind:'image',path:'small.png',mime:'image/png',maxBytes:3}}};
  const bounded=createAssetResolver(parseAssetPolicy(tooLarge,origin),{document:doc,fetch:mock});
  assert.equal(await bounded.image('studio.color'),null);bounded.dispose();
});
