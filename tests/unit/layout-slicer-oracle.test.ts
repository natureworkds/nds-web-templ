import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LAYOUT_REGISTRY, type AdminLayoutMode } from '@nds/shell/layout';
import { menuEntries, sliceMenuTree, type NavItem } from '@nds/shell/navigation';

interface LegacyNav {
  key: string;
  label: string;
  shortLabel?: string;
  icon?: string;
  path?: string;
  children?: LegacyNav[];
}
interface Oracle {
  source: string;
  registry: typeof LAYOUT_REGISTRY;
  fixtures: {id:string;tree:LegacyNav[];entriesSha256:string}[];
  cases: {id:string;route:{path:string;name?:string};mode:AdminLayoutMode;hide:boolean;split:boolean;sha256:string}[];
}
const oracle = JSON.parse(readFileSync('tests/fixtures/layout-slicer-baseline.json','utf8')) as Oracle;

function fromLegacy(item:LegacyNav):NavItem {
  const {children,path,...meta}=item;
  return children ? {...meta,children:children.map(fromLegacy)} : {...meta,target:{type:'route',path:path!}};
}
// Strip only the intentional public target representation change; compare every other field.
function legacyShape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(legacyShape);
  if (!value || typeof value !== 'object') return value;
  const record = value as Record<string,unknown>;
  const out:Record<string,unknown>={};
  for (const [key,v] of Object.entries(record)) {
    if (key==='target' && v && typeof v==='object' && 'type' in v && v.type==='route' && 'path' in v) out.path=v.path;
    else out[key]=legacyShape(v);
  }
  return out;
}
function canonical(v:unknown):unknown {
  if (Array.isArray(v)) return v.map(canonical);
  if (!v || typeof v!=='object') return v;
  const r=v as Record<string,unknown>;
  return Object.fromEntries(Object.keys(r).sort().filter(k=>r[k]!==undefined).map(k=>[k,canonical(r[k])]));
}
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(canonical(legacyShape(v)))).digest('hex');

test('frozen actual G1 layout and navigation oracle: all 264 slices and entry trees equal',()=>{
  assert.equal(oracle.source,'3fea9197df67ce1593fbae316e6f890e2bfd3499');
  assert.equal(oracle.cases.length,264);
  assert.deepEqual(LAYOUT_REGISTRY,oracle.registry);
  for (const fixture of oracle.fixtures) {
    assert.equal(hash(menuEntries(fixture.tree.map(fromLegacy))),fixture.entriesSha256,fixture.id);
  }
  for (const c of oracle.cases) {
    const fixture=oracle.fixtures.find(f=>f.id===c.id)!;
    const actual=sliceMenuTree(fixture.tree.map(fromLegacy),c.mode,c.route.path,c.hide,c.split,c.route.name);
    assert.equal(hash(actual),c.sha256,JSON.stringify(c));
  }
});
