"""Local G3 audit: cross-check actual immutable artifacts and previous evidence.
Run from repository root. No publication, network fetch or source writes.
"""
import csv
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

assert len(sys.argv) == 3, 'Usage: python scripts/verify-g3-local.py <evidence-root> <six-generated-apps-dir>'
root, evidence, matrix = Path.cwd(), Path(sys.argv[1]), Path(sys.argv[2])
candidate = evidence / 'M3-04' / 'candidate-archives-v4'
manifest = json.loads((candidate / 'compatibility.json').read_text())
source = manifest['sourceCommit']
def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def git(*args):
    return subprocess.check_output(['git', *args], text=True).strip()
def proof(stage, filename):
    text = (evidence / stage / filename).read_text()
    for found in reversed(list(re.finditer(r'^\{\s*$', text, re.M))):
        try:
            return json.JSONDecoder().raw_decode(text[found.start():])[0]
        except json.JSONDecodeError:
            pass
    raise AssertionError('No actual JSON evidence: ' + filename)
def tree(directory):
    return {p.relative_to(directory).as_posix():sha(p) for p in directory.rglob('*') if p.is_file()}

assert manifest['state'] == 'unpublished-candidate'
assert sha(root / 'pnpm-lock.yaml') == manifest['lockSha256']
assert not git('diff', '--name-only', source, 'HEAD', '--', 'src', 'packages', 'build'), 'Product source changed after candidate'
old_pkg=json.loads(git('show',source+':package.json'))
current_pkg=json.loads((root/'package.json').read_text())
for section in ('dependencies','devDependencies','peerDependencies'):
    assert old_pkg.get(section)==current_pkg.get(section),section
assert sha(evidence/'M3-04'/'candidate-evidence-snapshot.tsv') == manifest['evidenceSha256']
packages={p['name']:p for p in manifest['packages']}
assert len(packages)==9
edges={}
for name,p in packages.items():
    assert sha(candidate/p['archive'])==p['sha256']
    assert sha(candidate/p['sbom'])==p['sbomSha256']
    edges[name]=sorted(k for k in {**p['dependencies'],**p['peers']} if k.startswith('@nds/'))
    assert set(edges[name])<=packages.keys()
visiting,visited=set(),set()
order=[]
def visit(name):
    assert name not in visiting,'Package DAG cycle '+name
    if name in visited:return
    visiting.add(name)
    for dependency in edges[name]:visit(dependency)
    visiting.remove(name);visited.add(name);order.append(name)
for name in sorted(packages):visit(name)
assert len({packages[name]['version'] for name in ('@nds/theme-core','@nds/theme-runtime','@nds/theme-studio')})==1

with (root/'docs/tasks/v3-monorepo-migration-ledger.csv').open(encoding='utf-8-sig',newline='') as f:
    rows=list(csv.reader(f))
before=[r for r in rows[1:] if r[0] in ('P0','M1','M2','M3') and r[1]!='G3']
assert len(before)==24
for r in before:
    assert r[6]=='验收通过',r[1]
    assert (root/r[10]).is_file(),r[10]
    for commit in re.findall(r'\b[a-f0-9]{7,40}\b',r[7]):
        subprocess.run(['git','cat-file','-e',commit+'^{commit}'],check=True)
generated=[]
for key in ('A','B','C','D','upgrade','collision'):
    actual=json.loads((evidence/'M3-04'/'generated-build-evidence'/(key+'-build-evidence.json')).read_text())
    app=matrix/(key+' app')
    assert sha(app/'pnpm-lock.yaml')==actual['lockSha256']
    assert not (app/'packages').exists()
    for p in packages.values():
        assert sha(app/'vendor'/'nds-packages'/p['archive'])==p['sha256']
    assert tree(app/'dist'/'plugin')==actual['pluginFiles']
    if actual['host']:
        assert tree(app/'dist'/'spa')==actual['hostFiles']
    generated.append({'key':key,'lockSha256':actual['lockSha256'],'hostFiles':len(actual['hostFiles']),'pluginFiles':len(actual['pluginFiles'])})
assert len({r['lockSha256'] for r in generated})==1
compose=proof('M3-04','reciprocal-browser-style-ownership-retry.log')
assert compose['hostAndRemoteHashesUnchanged'] and compose['remoteSsoAbsent']
assert [p['host'] for p in compose['proof']]==['A','B','C','D']
for p in compose['proof']:
    assert not p['pageErrors']
    for shares in p.get('shared',[]):assert all(shares.values())
assert compose['proof'][2]['actualUpgradeRollback'] and compose['proof'][2]['actualConflictStyleClean'] and compose['proof'][2]['relativeStylePartialFailureClean']
stress=proof('M3-05','composition-stress-100.log')
stress_run=next(p for p in stress['proof'] if 'rounds' in p)
assert stress_run['rounds']==100 and stress_run['pluginsPerRound']==2 and stress_run['deltaMiB']<=4 and stress_run['allActionsAndStylesRemoved']
root_stress=(evidence/'M3-05'/'root-stress-100.log').read_text()
assert 'ALL M5 STRESS CHECKS PASSED (100 rounds)' in root_stress
root_delta=float(re.search(r'deltaMiB: ([\d.]+)',root_stress).group(1)); assert root_delta<=4
resources=proof('M3-06','ordinary-resource-final.log')
assert resources['installedArchivesOnly'] and resources['localFirst'] and resources['sameOriginHttp'] and resources['externalHttps']
assert resources['versionCacheIsolation'] and resources['lateAccountResponseCancelled'] and resources['credentialFree'] and resources['allBlobUrlsReleased'] and len(resources['failures'])==9 and not resources['pageErrors']
geometry=sum(proof('M3-06',f'generated-{product}-shell.log')['geometryCases'] for product in ('hybrid','admin'))
assert geometry==72
screen=json.loads((evidence/'M3-06'/'generated-screen-assets.log').read_text().splitlines()[-1])
assert screen['screenAndBlankRemoteRequests']==0 and screen['configuredFrameRequests']==0 and screen['adminFontAbsent']
print(json.dumps({'g3LocalAudit':True,'sourceCommit':source,'completedPrerequisites':len(before),'packages':list(packages),'dependencyDag':edges,'dependencyOrder':order,
                  'archiveAndSbomDigestVerified':True,'productSourceUnchanged':True,'generated':generated,'generatedLockIdentical':True,
                  'reciprocalHostsVerified':True,'root100DeltaMiB':root_delta,'composition100DeltaMiB':stress_run['deltaMiB'],'resourceGeometryCases':geometry,
                  'resourceFailuresFallback':len(resources['failures']),'screenRemoteRequests':screen['screenAndBlankRemoteRequests'],
                  'registry':'unpublished-awaiting-explicit-approval','nativeMacWindows':'not-currently-verified','productionIam':'not-yet-integrated'},ensure_ascii=False,indent=2))
