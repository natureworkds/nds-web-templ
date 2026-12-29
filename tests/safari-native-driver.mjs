import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';

export async function loopbackPort() {
  const server = http.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

/** Minimal W3C WebDriver transport; no external dependencies or remote browser. */
export async function driverCommand(origin, method, route, body) {
  const parsed = new URL(origin);
  assert.equal(parsed.hostname, '127.0.0.1', 'Only local driver transport allowed');
  const res = await fetch(origin + route, {
    method, headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(120000)
  });
  const result = await res.json();
  if (!res.ok || result.value?.error) throw new Error('WebDriver ' + route + ': ' + [result.value?.error,result.value?.message,String(res.status)].filter(Boolean).join(' | '));
  return result.value;
}

export async function openNativeSafari() {
  assert.equal(process.platform, 'darwin', 'Native Safari requires macOS; no Chromium/WebKit substitution');
  const origin = 'http://127.0.0.1:' + await loopbackPort();
  const driver = spawn('/usr/bin/safaridriver', ['--port', new URL(origin).port], {stdio:['ignore','inherit','inherit']});
  let spawnError;
  driver.on('error', error => { spawnError = error; });
  let sessionId;
  const close = async () => {
    try { if (sessionId) await driverCommand(origin,'DELETE','/session/' + sessionId); }
    finally { if (driver.exitCode === null) driver.kill('SIGTERM'); }
  };
  try {
    let ready = false;
    for (let i = 0; i < 80; i++) {
      if (spawnError || driver.exitCode !== null) throw spawnError || new Error('safaridriver exited '+driver.exitCode);
      try { await driverCommand(origin,'GET','/status'); ready = true; break; } catch {}
      await new Promise(resolve => setTimeout(resolve,250));
    }
    assert.ok(ready,'safaridriver not ready; verify Safari Allow remote automation');
    const session = await driverCommand(origin,'POST','/session',{capabilities:{alwaysMatch:{browserName:'safari',pageLoadStrategy:'normal'}}});
    sessionId = session.sessionId;
    assert.ok(sessionId && session.capabilities);
    assert.equal(session.capabilities.browserName.toLowerCase(),'safari');
    const call = (method, route, body) => driverCommand(origin,method,'/session/'+sessionId+route,body);
    await call('POST','/timeouts',{script:60000,pageLoad:90000});
    const evaluate = (fn, arg) => call('POST','/execute/async',{
      script:'const done=arguments[arguments.length-1]; Promise.resolve().then(()=>('+fn.toString()+')(arguments[0])).then(value=>done({ok:true,value:value??null}), e=>done({ok:false,error:String(e?.stack||e)}));',
      args:[arg ?? null]
    }).then(result=>{assert.ok(result?.ok,result?.error || 'Safari script failed');return result.value;});
    return {
      version:session.capabilities.browserVersion,
      capabilities:session.capabilities,
      goto:url=>call('POST','/url',{url}),
      reload:()=>call('POST','/refresh',{}),
      evaluate,
      movePointer:(x,y)=>call('POST','/actions',{actions:[{type:'pointer',id:'nds-safari-mouse',parameters:{pointerType:'mouse'},actions:[{type:'pointerMove',duration:150,origin:'viewport',x,y}]}]}),
      setWindowRect:rect=>call('POST','/window/rect',rect),
      findElement:selector=>call('POST','/element',{using:'css selector',value:selector}),
      clickElement:element=>{const id=element['element-6066-11e4-a52e-4f735466cecf'];assert.ok(id,'Missing WebDriver element identifier');return call('POST','/element/'+encodeURIComponent(id)+'/click',{});},
      close
    };
  } catch (error) { await close(); throw error; }
}
