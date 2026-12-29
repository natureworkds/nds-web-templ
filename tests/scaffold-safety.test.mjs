import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { validSlug, assertPluginId, assertTitle, normalizeBasePath } from '../tools/create/identity.mjs';
import { verifyTarget, withScaffoldTarget } from '../tools/create/target.mjs';
import { sourceFiles, copySourceFiles, readSourceInput } from '../tools/create/source-files.mjs';

test('Identifiers, titles and deployment base validate without writing', () => {
  assert.ok(validSlug('water-portal'));
  assert.ok(!validSlug('CON'));
  assert.ok(!validSlug('con'));
  assert.ok(!validSlug('foo/escape'));
  for (const id of ['screen', 'demo-map', 'dashboard', 'workspace', '_nds', 'demo-dispatch']) {
    assert.throws(() => assertPluginId(id), /reserved/);
  }
  for (const title of ['', ' ', 'line\nbreak', 'a'.repeat(101)]) assert.throws(() => assertTitle(title));
  assert.doesNotThrow(() => assertTitle('GIS 管网插件'));
  assert.equal(normalizeBasePath('/portal'), '/portal/');
  assert.equal(normalizeBasePath('/portal.v3/'), '/portal.v3/');
  for (const value of ['//host/path', '/a/../b', '/a/%2e%2e/b', '/a/%2f/b', '/a/%5c/b', '/a//b', '/a?q=1', '/a#b', '/a b', '/a/%00']) {
    assert.throws(() => normalizeBasePath(value));
  }
});

test('Target canonicalization and staging preserve every existing file', async () => {
  const parent = await mkdtemp(path.join(os.tmpdir(), 'nds-scaffold-safe-'));
  try {
    const base = await realpath(parent);
    const source = path.join(base, 'template');
    await mkdir(source);
    await assert.rejects(verifyTarget(base, source), /outside/);
    await assert.rejects(verifyTarget(path.join(source, 'new'), source), /outside/);
    const link = path.join(base, 'link');
    await symlink(source, link, process.platform === 'win32' ? 'junction' : 'dir');
    await assert.rejects(verifyTarget(link, source), /symlink/);
    await assert.rejects(verifyTarget(path.join(link,'sub'), source), /symlink|outside/);
    const target = path.join(base, '新建 工程');
    await assert.rejects(withScaffoldTarget(target, source, async stage => {
      await writeFile(path.join(stage, 'partial'), 'fixture');
      throw new Error('simulated generator failure');
    }), /simulated/);
    assert.ok(!(await readdir(base)).includes('新建 工程'));
    await mkdir(target);
    const result = await withScaffoldTarget(target, source, async stage => {
      await writeFile(path.join(stage, 'README.md'), 'generated');
      return { ok: true };
    });
    assert.equal(result.root, target);
    assert.equal(await readFile(path.join(target, 'README.md'), 'utf8'), 'generated');
    await assert.rejects(verifyTarget(target, source), /not empty/);
    const race = path.join(base, 'concurrent');
    await assert.rejects(withScaffoldTarget(race, source, async stage => {
      await writeFile(path.join(stage, 'README.md'), 'generated');
      await mkdir(race); await writeFile(path.join(race, 'keep.txt'), 'untouched');
      return {};
    }), /not empty/);
    assert.equal(await readFile(path.join(race, 'keep.txt'), 'utf8'), 'untouched');
    assert.deepEqual(await readdir(race), ['keep.txt']);
    assert.ok(!(await readdir(base)).some(name => name.startsWith('.nds-create-')));
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('Only tracked deployable template files are copied, excluding local secrets', async () => {
  const parent = await mkdtemp(path.join(os.tmpdir(), 'nds-scaffold-source-'));
  try {
    const src=path.join(parent,'source'), dst=path.join(parent,'output');
    await mkdir(path.join(src,'src'), {recursive:true});
    execFileSync('git', ['init','-q'], {cwd:src});
    await writeFile(path.join(src,'src','view.ts'), 'export const valid = true;');
    await writeFile(path.join(src,'src','local.txt'), 'not tracked');
    await writeFile(path.join(src,'src','.env'), 'example=private');
    execFileSync('git',['add','src/view.ts','src/.env'],{cwd:src});
    const inventory = sourceFiles(src);
    assert.deepEqual(inventory, ['src/view.ts']);
    assert.equal(await copySourceFiles(src,dst,inventory),1);
    assert.deepEqual(await readdir(path.join(dst,'src')), ['view.ts']);
  } finally {
    await rm(parent, {recursive:true,force:true});
  }
});

test('Locally generated product declaration is not a scaffold source fingerprint input', async () => {
  const parent = await mkdtemp(path.join(os.tmpdir(), 'nds-scaffold-generated-declaration-'));
  try {
    const source=path.join(parent,'source'), target=path.join(parent,'target');
    await mkdir(path.join(source,'src/typings'),{recursive:true});
    execFileSync('git',['init','-q'],{cwd:source});
    const file='src/typings/components.d.ts';
    await writeFile(path.join(source,file),'reviewed full template declarations');
    execFileSync('git',['add',file],{cwd:source});
    const reviewed=await readSourceInput(source,file);
    await writeFile(path.join(source,file),'screen-only generated declarations');
    assert.deepEqual(await readSourceInput(source,file),reviewed);
    await copySourceFiles(source,target,[file]);
    assert.equal(await readFile(path.join(target,file),'utf8'),'reviewed full template declarations');
    assert.equal(await readFile(path.join(source,file),'utf8'),'screen-only generated declarations');
  } finally {await rm(parent,{recursive:true,force:true});}
});
