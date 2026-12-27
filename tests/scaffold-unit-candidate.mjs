import { mkdtemp, readdir, readFile, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { APP_PACKAGES } from '../tools/create/candidate.mjs';
import { inspectPackageArtifact } from '../tools/create/artifact.mjs';

const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
// Unit-only structural fixture when no already-verified candidate is supplied.
// These real pack bytes are NOT a release acceptance or complete release SBOM.
export async function scaffoldUnitCandidate(){
  if(process.env.NDS_PACKAGE_CANDIDATE)return {directory:process.env.NDS_PACKAGE_CANDIDATE,dispose:async()=>{}};
  const root=process.cwd(),directory=await mkdtemp(path.join(os.tmpdir(),'nds-candidate-unit-fixture-'));
  const packages=[];
  try{
    for(const name of APP_PACKAGES){
      const before=new Set(await readdir(directory));
      const result=spawnSync('pnpm',['--filter',name,'pack','--pack-destination',directory],{cwd:root,encoding:'utf8'});
      assert.equal(result.status,0,result.stdout+'\n'+result.stderr);
      const archive=(await readdir(directory)).find(f=>!before.has(f)&&f.endsWith('.tgz'));
      assert.ok(archive);
      const bytes=await readFile(path.join(directory,archive));
      const source=JSON.parse(await readFile(path.join(root,'packages',name.slice(5),'package.json'),'utf8'));
      const {pkg}=inspectPackageArtifact(bytes,name,source.version);
      const sbom=archive.replace(/\.tgz$/,'.sbom.json');
      const sbomBytes=JSON.stringify({bomFormat:'CycloneDX',metadata:{component:{name,version:pkg.version}},fixtureOnly:true});
      await writeFile(path.join(directory,sbom),sbomBytes);
      packages.push({name,version:pkg.version,archive,sha256:hash(bytes),sbom,sbomSha256:hash(sbomBytes),dependencies:pkg.dependencies??{},peers:pkg.peerDependencies??{}});
    }
    const compatibility={};
    for(const name of ['vue','pinia','vue-router','tdesign-vue-next','tdesign-icons-vue-next','@module-federation/runtime','tvision-color']){
      compatibility[name]={installed:JSON.parse(await readFile(path.join(root,'node_modules',name,'package.json'),'utf8')).version};
    }
    const sourceCommit=spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).stdout.trim();
    await writeFile(path.join(directory,'compatibility.json'),JSON.stringify({
      schemaVersion:1,state:'unpublished-candidate',fixtureOnly:true,sourceCommit,lockSha256:hash(await readFile(path.join(root,'pnpm-lock.yaml'))),evidenceSha256:hash('unit-only fixture'),compatibility,packages
    }));
    return {directory,dispose:()=>rm(directory,{recursive:true,force:true})};
  }catch(error){await rm(directory,{recursive:true,force:true});throw error;}
}
