import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

test('Shell source only depends on its own code, Vue, TDesign and VueUse; no root/host/private UI imports', () => {
  const root=path.resolve('packages/shell/src');
  const files=(folder:string):string[]=>readdirSync(folder,{withFileTypes:true}).flatMap(entry=>
    entry.isDirectory()?files(path.join(folder,entry.name)):[path.join(folder,entry.name)]);
  for(const file of files(root).filter(f=>/\.(ts|vue|less|css)$/.test(f))){
    const code=readFileSync(file,'utf8');
    assert.doesNotMatch(code,/:deep\(\s*\.t-/u,file);
    for(const [,id] of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)){
      if(id.startsWith('.')) {
        assert.ok(path.resolve(path.dirname(file),id).startsWith(root+path.sep),file+': '+id);
      } else {
        assert.match(id,/^(?:vue|tdesign-vue-next|tdesign-icons-vue-next|@vueuse\/core|@nds\/shell)(?:\/|$)/,file+': '+id);
      }
    }
  }
});
