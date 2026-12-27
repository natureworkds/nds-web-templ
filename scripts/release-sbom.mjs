import assert from 'node:assert/strict';
import { existsSync, realpathSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { readJson } from './release-policy.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
function locate(from, name) {
  for (let dir = from; ; dir = dirname(dir)) {
    const entry = join(dir, 'node_modules', name, 'package.json');
    if (existsSync(entry)) return dirname(realpathSync(entry));
    if (dirname(dir) === dir) return undefined;
  }
}
export function makeSbom(root, pkg, archiveManifest) {
  const components = new Map(), edges = new Map(), omitted = [];
  function visit(path, manifest = readJson(join(path, 'package.json'))) {
    const location = relative(root, path);
    assert.ok(!location.startsWith('..'), 'Unexpected dependency outside workspace: ' + manifest.name);
    const ref = manifest.name + '@' + manifest.version + '#' + hash(location).slice(0, 12);
    if (components.has(ref)) return ref;
    const component = { type: 'library', name: manifest.name, version: manifest.version, 'bom-ref': ref,
      purl: 'pkg:npm/' + manifest.name.replace('@', '%40') + '@' + encodeURIComponent(manifest.version) };
    if (typeof manifest.license === 'string') component.licenses = [{ license: { name: manifest.license } }];
    else component.properties = [{ name: 'nds:license-status', value: 'not-declared' }];
    components.set(ref, component);
    const deps = { ...manifest.dependencies, ...manifest.optionalDependencies, ...manifest.peerDependencies };
    const references = new Set();
    for (const [name, range] of Object.entries(deps)) {
      const child = locate(path, name);
      if (!child) {
        const optional = manifest.optionalDependencies?.[name] || manifest.peerDependenciesMeta?.[name]?.optional;
        assert.ok(optional, 'Required dependency not installed: ' + manifest.name + ' → ' + name);
        omitted.push({ parent: ref, name, range, reason: 'optional-not-installed' });
      } else references.add(visit(child));
    }
    edges.set(ref, [...references].sort());
    return ref;
  }
  const ref = visit(pkg.path, archiveManifest);
  const component = components.get(ref);
  components.delete(ref);
  return { bomFormat: 'CycloneDX', specVersion: '1.6', version: 1,
    metadata: { component, properties: [{ name: 'nds:scope', value: 'actual installed runtime, optional and peer graph; no dev or unsaved hoisted dependencies' },
      { name: 'nds:optional-omissions', value: JSON.stringify(omitted) }] },
    components: [...components.values()].sort((a,b)=>a['bom-ref'].localeCompare(b['bom-ref'])),
    dependencies: [...edges].map(([ref, dependsOn])=>({ ref, dependsOn })).sort((a,b)=>a.ref.localeCompare(b.ref))
  };
}
