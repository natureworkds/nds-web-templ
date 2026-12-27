import assert from 'node:assert/strict';
import test from 'node:test';
import type { RemotePluginManifest } from '@nds/plugin-sdk';
import { resolveRemoteManifestUrls, validateRemoteManifestMeta } from '../../packages/platform-runtime/src/plugins/remote-loader';

const source='https://cdn.example.invalid/plugins/water/1.2.0/manifest.json';
const manifest:RemotePluginManifest={id:'water-business',version:'1.2.0',sdkRange:'^3.0.0',entry:'./remoteEntry.js',assetsBase:'./',styles:['assets/business.css'],integrity:'sha256-fixture'};
test('relative plugin resources resolve against the manifest directory, not current host route',()=>{
  const normalized=resolveRemoteManifestUrls(manifest,source);
  assert.equal(normalized.entry,'https://cdn.example.invalid/plugins/water/1.2.0/remoteEntry.js');
  assert.equal(normalized.assetsBase,'https://cdn.example.invalid/plugins/water/1.2.0/');
  assert.deepEqual(normalized.styles,['https://cdn.example.invalid/plugins/water/1.2.0/assets/business.css']);
  assert.equal(manifest.entry,'./remoteEntry.js');
  validateRemoteManifestMeta(normalized,['https://cdn.example.invalid'],[]);
});
test('resolved entry, style and assets-base origins are all checked fail closed',()=>{
  for(const partial of [{entry:'https://other.example.invalid/remoteEntry.js'},{styles:['//other.example.invalid/style.css']},{assetsBase:'https://other.example.invalid/assets/'}]){
    const normalized=resolveRemoteManifestUrls({...manifest,...partial},source);
    assert.throws(()=>validateRemoteManifestMeta(normalized,['https://cdn.example.invalid'],[]),/Blocked remote origin/);
  }
});

import { assertAcyclicActiveGraph, resolvePluginOrder } from '../../packages/platform-runtime/src/plugins/dependency-graph';
test('active graph cannot acquire a mandatory cycle through an upgrade',()=>{
  const a={id:'a',version:'1.0.0'}, b={id:'b',version:'1.0.0',requires:{a:'^1.0.0'}};
  assert.doesNotThrow(()=>resolvePluginOrder([{...a,requires:{b:'^1.0.0'}}],new Map([['a','1.0.0'],['b','1.0.0']])));
  assert.throws(()=>assertAcyclicActiveGraph([{...a,requires:{b:'^1.0.0'}}],[a,b]),/Circular active plugin dependency/);
  assert.throws(()=>assertAcyclicActiveGraph([{...a,version:'2.0.0'}],[a,b]),/Incompatible required dependency/);
  assert.doesNotThrow(()=>assertAcyclicActiveGraph([{id:'other',version:'1.0.0'}],[b]));
});

import { mountPluginStyles } from '../../packages/platform-runtime/src/plugins/style-loader';
test('partial plugin stylesheet load failure removes every attached link',async()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'document');
  const attached=new Set<object>();
  const fake={
    createElement(){return {href:'',dataset:{},onload:()=>{},onerror:()=>{},remove(){attached.delete(this);}};},
    head:{appendChild(link:{href:string;onload:()=>void;onerror:()=>void}){attached.add(link);queueMicrotask(()=>link.href.includes('missing.css')?link.onerror():link.onload());}}
  };
  Object.defineProperty(globalThis,'document',{configurable:true,value:fake});
  try{
    await assert.rejects(mountPluginStyles({...manifest,styles:['https://cdn.example.invalid/good.css','https://cdn.example.invalid/missing.css']},'fixture',['https://cdn.example.invalid']),/Failed to load plugin style/);
    assert.equal(attached.size,0);
  }finally{if(original)Object.defineProperty(globalThis,'document',original);else Reflect.deleteProperty(globalThis,'document');}
});
