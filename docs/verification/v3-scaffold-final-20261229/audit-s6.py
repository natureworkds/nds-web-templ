#!/usr/bin/env python3
"""Fail closed when native or final local gate proof is incomplete; no publishing."""
from pathlib import Path
import sys,json,hashlib,zipfile,subprocess,re
e=Path(sys.argv[1]); repo=Path(sys.argv[2]); proof=Path(sys.argv[3])
def sh(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def load(p):return json.loads(Path(p).read_text())
def jp(z,n):return json.loads(z.read(n))
assert subprocess.check_output(['git','-C',str(repo),'rev-parse','HEAD'],text=True).strip()=='0a56b23bda5da09f48741649d6dbbfd5673ef706'
assert subprocess.run(['git','-C',str(repo),'diff','--exit-code','85252e29','HEAD','--','src','packages'],capture_output=True).returncode==0
s4=load(e/'s4/v3/audit-final.json')
assert s4['requiredGateCount']==s4['requiredGatePasses']==44 and not s4['errors']
assert len(s4['extra'])==9 and set(s4['extra'].values())=={'0'}
assert len(s4['cold'])==15 and set(s4['cold'].values())=={'0'}
assert s4['preservedOriginalCoreFiles']==21
assert s4['scaffoldEnvelopeSha256']=='d2d3d513cb5ef4c02befaa2e1b717abb90e576c2d512bb98bf80e8dd7be205ae'
assert sh(e/'s3/scaffold-candidate-v3/scaffold-locks.json')==s4['scaffoldEnvelopeSha256']
node24=(e/'s5/node24-exits.tsv').read_text().splitlines()
assert len(node24)==4 and all(x.endswith('\t0') for x in node24[1:])
win=e/'s5/native-evidence/NDS-v3-Windows原生完整浏览器复验证据-b3c2ecf4.zip'
mac=e/'s5/mac-native/NDS-v3-macOS原生完整复验证据-0a56b23b.zip'
assert sh(win)=='5ae4472adf59d315f0de0fa851e881331d21a853a2994d08d583d6b2cc7701b4'
assert sh(mac)=='85c00995487e0bb456ebc846a570a13d0871a99d558abdba577fb60e2199d349'
def browser_case(r):
 assert r['deepLink'] and r['reload'] and r['cssHmr'] and r['codeHmr'] and r['hostBytesUnchanged']
 assert r['devAeRequests']==2
def pure_case(p):
 assert all(p.get(k) is True for k in ['realSfc','event','mockAction','cssHmr','vueHmr','stateRetained','productionUnchanged'])
 assert p['pageErrors']==[]
with zipfile.ZipFile(win) as z:
 assert z.testzip() is None and z.read('native-matrix-retry.exit').strip()==b'0'
 raw=z.read('native-matrix-retry.log').decode()
 assert '"platform": "win32"' in raw
 for browser in ['chrome','msedge']:
  for key in 'EBG':
   name=next(n for n in z.namelist() if n.endswith(f'/{browser}-{key}-preview-dev.json'))
   r=jp(z,name)['result'][0];browser_case(r);assert r['pageErrors']==[]
  name=next(n for n in z.namelist() if n.endswith(f'/{browser}-pure-playground.json'));pure_case(jp(z,name))
with zipfile.ZipFile(mac) as z:
 assert z.testzip() is None
 for line in z.read('SHA256SUMS.txt').decode().splitlines():
  digest,n=line.split('  ',1);assert hashlib.sha256(z.read(n)).hexdigest()==digest
 s=jp(z,'safari-proof/safari-preview-probe.json')
 assert s['platform']=='darwin' and s['arch']=='arm64' and s['nativeSafari'] and not s['preparationOnly'] and s['complete']
 assert s['capabilities']['browserName']=='Safari' and s['capabilities']['safari:useSimulator'] is False
 assert len(s['results'])==3 and {r['key'] for r in s['results']}==set('EBG')
 for r in s['results']:
  browser_case(r);assert r['recordedRemoteBaseline'] and r['remoteBytesUnchanged'] and r['previewDirect'] and not r['previewObservedErrors'] and not r['devErrors']
 for key in 'EBG':
  r=jp(z,f'原生 生成工程/chrome-{key}-preview-dev.json')['result'][0];browser_case(r);assert not r['pageErrors']
 for channel in ['chrome','safari']:pure_case(jp(z,f'final-stable-browser-proof/{channel}-pure-playground.json'))
 for name in ('safari-native-app-pure-stable-1','safari-native-app-pure-stable-2','safari-native-app-pure-stable-3','safari-native-app-pure-compact-stable','chrome-native-app-pure-stable'):
  log=z.read('proof/'+name+'.log').decode();x=json.loads(log[log.index('{\n'):]);assert x['negativeCases']==4 and x['ping'] and x['unload'] and x['unchangedHost'] and x['unchangedRemote'] and x['credentialFree'] and not x['pageErrors']
 assert '# pass 97' in z.read('proof/root-unit-final.log').decode()
 assert '"format": "core-only"' in z.read('proof/local-pack-check.log').decode() and '"evidenceVerified": true' in z.read('proof/local-pack-check.log').decode()
assert (e/'s6/unified-release.exit').read_text().strip()=='0'
actual=load(proof/'exits.json')
expected=['candidate','types','root-unit','scaffold-unit','release-plan','governance','governance-tests','candidate','root-hybrid','pure-absolute','platform-vue','foundation','access','candidate','generated','preview-dev','managed','stress100']
assert [i['name'] for i in actual]==expected and all(i['exit']==0 for i in actual), actual
assert '# pass 97' in (proof/'root-unit.log').read_text() and '# fail 0' in (proof/'root-unit.log').read_text()
assert '# pass 10' in (proof/'governance-tests.log').read_text()
assert '# pass 9' in (proof/'release-plan.log').read_text()
report={'source':'0a56b23bda5da09f48741649d6dbbfd5673ef706','sourceRuntimeDiffFrom85252e29':False,'frozenEnvelopeSha256':s4['scaffoldEnvelopeSha256'],'originalGatePasses':44,'extraGatePasses':9,'coldGatePasses':15,'linuxNode22_24':True,'windowsNative':{'sha256':sh(win),'browserCases':6,'aeRequests':12},'macNative':{'sha256':sh(mac),'browserCases':6,'aeRequests':12,'safariDesktopStablePasses':3,'safariCompactPass':True},'finalUnifiedReleaseGates':actual,'passed':True,'realIAMVerified':False,'published':False,'hostedCI':False}
print(json.dumps(report,ensure_ascii=False,indent=2))
