import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { launchBrowser } from '../browser-launch.mjs';

// Reversible release switch, same origin and storage, isolated browser context.
assert.ok(process.env.NDS_ROLLBACK_DIST, 'Build exact baseline f5560e61 in a separate directory first');
const candidate = path.resolve('dist/spa');
const baseline = path.resolve(process.env.NDS_ROLLBACK_DIST);
let root = baseline, newConfigOnOld = false;
const mime = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml' };
const server = http.createServer(async (req,res) => {
  const u = new URL(req.url,'http://127.0.0.1');
  const dir = newConfigOnOld && u.pathname === '/config.js' ? candidate : root;
  const file = path.join(dir,u.pathname === '/' ? 'index.html' : u.pathname);
  res.setHeader('cache-control','no-store');
  try {
    res.setHeader('content-type', mime[path.extname(file)] || 'application/octet-stream');
    res.end(await readFile(file));
  } catch {
    res.setHeader('content-type','text/html'); res.end(await readFile(path.join(dir,'index.html')));
  }
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const url = 'http://127.0.0.1:' + server.address().port + '/';
const browser = await launchBrowser();
const pageErrors = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', e => pageErrors.push(e.message));
  const load = async () => {
    await page.goto(url,{waitUntil:'networkidle'});
    await page.getByTestId('dashboard-base-page').waitFor();
  };
  const save = async (color,layout) => {
    await page.evaluate(async ({color,layout}) => {
      const s = window.__NDS_LAYOUT_STORE__;
      await s.setLayout(layout);
      if (!s.adminTheme.change({brandInput:color,brandRegenerated:true})) throw Error('Rejected profile');
      await s.saveAdminTheme();
    },{color,layout});
  };
  const snapshot = () => page.evaluate(() => {
    const s = window.__NDS_LAYOUT_STORE__;
    const keys = Object.keys(localStorage).filter(key => key.startsWith('nds:theme:'));
    const record = JSON.parse(localStorage.getItem(keys[0]));
    return {keys,layout:s.layout,brand:s.brandTheme,record};
  });
  await load();
  await save('#E34D59','mix');
  const old = await snapshot();
  assert.equal(old.brand,'#E34D59'); assert.equal(old.layout,'mix');
  root = candidate;
  await load();
  assert.deepEqual(await snapshot(),old,'Upgrade must hydrate without rewriting the prior record');
  await save('#0894FA','dual-column');
  const upgraded = await snapshot();
  assert.equal(upgraded.brand,'#0894FA'); assert.equal(upgraded.layout,'dual-column');
  assert.deepEqual(upgraded.keys,old.keys);
  root = baseline;
  // The old strict config parser intentionally rejects the new optional root key.
  newConfigOnOld = true;
  await page.goto(url,{waitUntil:'networkidle'});
  await page.getByTestId('configuration-error').waitFor();
  newConfigOnOld = false;
  // Roll back old dist AND config together; no clearing/migration of user storage.
  await load();
  assert.deepEqual(await snapshot(),upgraded,'Rollback must hydrate candidate record intact');
  root = candidate;
  await load();
  assert.deepEqual(await snapshot(),upgraded,'Re-upgrade must preserve rollback state');
  assert.deepEqual(pageErrors,[]);
  console.log(JSON.stringify({browser:browser.version(),baseline:'f5560e61',oldToNew:true,newToOld:true,reUpgrade:true,storageKeyAndRecordUnchanged:true,oldWithNewConfigRejected:true,pageErrors},null,2));
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
