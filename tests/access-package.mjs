import { parseArchiveListing, commandInvocation } from '../scripts/release-policy.mjs';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const root = resolve(import.meta.dirname, '..');
const temp = mkdtempSync(join(tmpdir(), 'nds-access-independent-'));
const run = (cwd, command, args) => {
  const invocation=commandInvocation(command,args);
  const r=spawnSync(invocation.program,invocation.args,{cwd,encoding:'utf8',maxBuffer:20*1024*1024});
  console.log('$',command,args.join(' '), '\n', r.stdout, r.stderr);
  assert.equal(r.status,0,r.error?.message || 'command failed');
  return r.stdout;
};
const write=(name,value)=>writeFileSync(join(temp,name),typeof value==='string'?value:JSON.stringify(value,null,2)+'\n');
try {
  const archiveDir=join(temp,'archives');
  mkdirSync(archiveDir);
  run(join(root,'packages/access'),'pnpm',['pack','--pack-destination',archiveDir]);
  const archives = readdirSync(archiveDir).filter(f=>f.endsWith('.tgz'));
  assert.equal(archives.length,1);
  const archive=join(archiveDir,archives[0]);
  const members=parseArchiveListing(run(temp,'tar',['-tzf',archive]));
  assert.ok(members.includes('package/dist/index.js'));
  assert.ok(members.includes('package/dist/index.d.ts'));
  assert.ok(!members.some(m=>m.startsWith('package/src/')||m.includes('node_modules')));
  const manifest=JSON.parse(run(temp,'tar',['-xOzf',archive,'package/package.json']));
  assert.equal(manifest.name,'@nds/access');
  assert.equal(manifest.private,true);
  assert.equal(manifest.dependencies,undefined);
  assert.equal(manifest.peerDependencies,undefined);
  const sha=createHash('sha256').update(readFileSync(archive)).digest('hex');
  console.log('ARCHIVE_SHA256',sha);
  write('package.json',{name:'independent-access-consumer',private:true,type:'module',dependencies:{'@nds/access':'file:archives/'+archives[0]},devDependencies:{typescript:'6.0.3'}});
  write('pnpm-workspace.yaml','packages: []\nlinkWorkspacePackages: false\nshamefullyHoist: false\n');
  write('tsconfig.json',{compilerOptions:{target:'ES2022',lib:['ES2022','DOM'],types:[],module:'NodeNext',moduleResolution:'NodeNext',strict:true,skipLibCheck:false,outDir:'build'},include:['consumer.ts']});
  write('consumer.ts',`
import { createAccessRuntime, createTrustedPageRegistry, type AuthAdapter, type AccessSnapshot } from '@nds/access';
const registry=createTrustedPageRegistry([{kind:'page',pageKey:'home',routeName:'home'},{kind:'iframe',resourceId:'frame'}]);
const adapter:AuthAdapter={async load():Promise<AccessSnapshot>{return {userId:'alice',permissions:['work:read'],menus:[],routeGrants:[{kind:'page',pageKey:'home'}],revision:'r1'};},async logout(){}};
const access=createAccessRuntime(registry,adapter);
await access.refresh();
if(!access.can('work:read') || !access.resolve({kind:'page',pageKey:'home'}) || access.resolve({kind:'iframe',resourceId:'frame'})) throw Error('access contract mismatch');
await access.logout();
if(access.can('work:read')) throw Error('access not revoked');
`);
  copyFileSync(join(root,'tests/unit/access.test.ts'),join(temp,'access.test.ts'));
  const store=process.env.NDS_TEST_PNPM_STORE;
  const args=store?['--store-dir',store]:[];
  run(temp,'pnpm',['install','--prefer-offline',...args]);
  const firstLock=createHash('sha256').update(readFileSync(join(temp,'pnpm-lock.yaml'))).digest('hex');
  run(temp,'pnpm',['install','--frozen-lockfile','--prefer-offline',...args]);
  assert.equal(createHash('sha256').update(readFileSync(join(temp,'pnpm-lock.yaml'))).digest('hex'),firstLock);
  run(temp,'pnpm',['exec','tsc','-p','tsconfig.json']);
  run(temp,process.execPath,['build/consumer.js']);
  run(temp,process.execPath,['--test','access.test.ts']);
  if(process.env.NDS_NODE24) {
    run(temp,process.env.NDS_NODE24,['--version']);
    run(temp,process.env.NDS_NODE24,['build/consumer.js']);
    run(temp,process.env.NDS_NODE24,['--test','access.test.ts']);
  }
  if(process.env.NDS_ACCESS_ARCHIVE_DIR) {
    mkdirSync(process.env.NDS_ACCESS_ARCHIVE_DIR,{recursive:true});
    copyFileSync(archive,join(process.env.NDS_ACCESS_ARCHIVE_DIR,archives[0]));
  }
  console.log('ACCESS_PACK_CONSUMER_OK',JSON.stringify({sha,firstLock,members:members.length}));
} finally {
  rmSync(temp,{force:true,recursive:true});
}
