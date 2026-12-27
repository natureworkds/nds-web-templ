import { copyCandidateArchive } from './e2e/candidate-archive.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, writeFile, copyFile, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const repo = process.cwd();
const pnpm = process.env.npm_execpath;
assert.ok(pnpm, 'Run through pnpm test:theme:core:pack');
function run(cwd, args) {
  const result = spawnSync(process.execPath, [pnpm, ...args], { cwd, encoding: 'utf8', stdio: 'pipe' });
  if (result.status !== 0) throw new Error([args.join(' '), result.stdout, result.stderr, result.error].join('\n'));
  return result.stdout;
}
const consumer = await mkdtemp(path.join(os.tmpdir(), 'nds-theme-core-consumer-'));
try {
  if(!copyCandidateArchive('@nds/theme-core',consumer))run(repo, ['--filter', '@nds/theme-core', 'pack', '--pack-destination', consumer]);
  const tgz = (await readdir(consumer)).find(f=>f.endsWith('.tgz'));
  assert.ok(tgz);
  await writeFile(path.join(consumer,'package.json'), JSON.stringify({
    name:'theme-core-clean-consumer',
    type:'module',
    private:true,
    dependencies:{'@nds/theme-core':'file:./'+tgz},
    devDependencies:{typescript:'6.0.3'}
  }));
  const store = process.env.NDS_TEST_PNPM_STORE;
  const args = ['install','--ignore-scripts'];
  if (store) args.push('--store-dir', store);
  run(consumer, args);
  await copyFile(path.join(repo,'tests/fixtures/theme-core-baseline.json'),path.join(consumer,'oracle.json'));
  await writeFile(path.join(consumer,'compare.mjs'), `
    import assert from 'node:assert/strict';
    import {createHash} from 'node:crypto';
    import {readFileSync} from 'node:fs';
    import {compileAdminTokens, exportThemeFile, parseAdminThemeJson, defaultAdminTheme, createThemeImportGate} from '@nds/theme-core';
    import {FONT_SIZE_TOKEN_LIST} from '@nds/theme-core/official';
    const hash = x=>createHash('sha256').update(x).digest('hex');
    const oracle=JSON.parse(readFileSync('oracle.json','utf8'));
    let tokens=0, files=0;
    for(const p of oracle.profiles){
      for(const [mode,want] of Object.entries(p.tokenHashes)){
        assert.equal(hash(JSON.stringify(compileAdminTokens(p.profile,mode))),want,p.name+' '+mode);tokens++;
      }
      for(const [kind,want] of Object.entries(p.fileHashes)){
        assert.equal(hash(exportThemeFile(p.profile,kind).text),want,p.name+' '+kind);files++;
      }
    }
    const {schemaVersion,neutralBase,brandRegenerated,overrides,lineHeight,...legacy}=defaultAdminTheme();
    assert.deepEqual(parseAdminThemeJson(JSON.stringify({...legacy,schemaVersion:1})),defaultAdminTheme());
    assert.throws(()=>parseAdminThemeJson(JSON.stringify({...defaultAdminTheme(),overrides:{'--evil':'url(https://invalid.example)'}})));
    assert.throws(()=>parseAdminThemeJson(' '.repeat(65537)),/64 KiB/);
    assert.throws(()=>parseAdminThemeJson(JSON.stringify({...defaultAdminTheme(),overrides:{'--td-shadow-1':'汉'.repeat(23000)}})),/64 KiB/);
    const gateContext={user:'alice',shell:'admin',revision:1,brand:'#0052D9'};
    const gate=createThemeImportGate(()=>gateContext);
    let finish;
    const pending=gate.read({size:120,text:()=>new Promise(resolve=>{finish=resolve})});
    gateContext.user='bob';finish(JSON.stringify(defaultAdminTheme()));
    assert.equal((await pending).status,'stale');
    assert.equal(typeof document,'undefined');
    assert.equal(FONT_SIZE_TOKEN_LIST.length,16);
    console.log(JSON.stringify({node:process.version,tokens,files,v1:true,invalid:true,oversize:true,stale:true}));
  `);
  await writeFile(path.join(consumer,'consumer.ts'), `
    import { compileAdminTokens, defaultAdminTheme, type AdminThemeProfile, type ResolvedThemeMode } from '@nds/theme-core';
    import { FONT_SIZE_TOKEN_LIST } from '@nds/theme-core/official';
    const profile:AdminThemeProfile=defaultAdminTheme();
    const mode:ResolvedThemeMode='dark';
    const result:Record<string,string>=compileAdminTokens(profile,mode);
    export const sample = [FONT_SIZE_TOKEN_LIST.length,result['--td-brand-color']];
  `);
  const result = spawnSync(process.execPath,['compare.mjs'],{cwd:consumer,encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  console.log(result.stdout.trim());
  run(consumer,['exec','tsc','--noEmit','--module','NodeNext','--target','ES2022','--lib','ES2022','--strict','consumer.ts']);
  const pkg=JSON.parse(await readFile(path.join(consumer,'node_modules/@nds/theme-core/package.json'),'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies),['zod']);
  const dist=await readdir(path.join(consumer,'node_modules/@nds/theme-core/dist'));
  assert.ok(dist.includes('THIRD-PARTY-NOTICES.md')&&dist.includes('index.d.ts')&&dist.includes('official.js'));
  console.log('Packed Core clean-room Native Node, NodeNext declarations and notices passed');
} finally {
  await rm(consumer,{recursive:true,force:true});
}
