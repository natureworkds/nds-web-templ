import { expandSideGroup } from './admin-navigation.mjs';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { launchBrowser } from './browser-launch.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const spaDir = path.join(repoRoot, 'dist/spa');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const spaServer = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const rel = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
  const file = path.join(spaDir, rel);
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    const fallback = await readFile(path.join(spaDir, 'index.html'));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fallback);
  }
});

// :19545 Mock LLM / AG-UI SSE server capturing exact outbound payloads
const llmReceivedPayloads = [];
const llmServer = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();

  let rawBody = '';
  for await (const chunk of req) rawBody += chunk;
  const body = JSON.parse(rawBody || '{}');
  llmReceivedPayloads.push(body);

  if (body.mode === 'fail') {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: 'Simulated LLM 500' }));
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive'
  });

  if (body.mode === 'slow') {
    let i = 0;
    const timer = setInterval(() => {
      if (res.writableEnded) return clearInterval(timer);
      if (i < 5) {
        res.write(`data: ${JSON.stringify({ delta: `Chunk-${i + 1} ` })}\n\n`);
        i += 1;
      } else {
        res.write('data: [DONE]\n\n');
        clearInterval(timer);
        res.end();
      }
    }, 350);
    req.on('close', () => clearInterval(timer));
    return;
  }

  res.write(`data: ${JSON.stringify({ delta: '已收到脱敏态势，' })}\n\n`);
  res.write(`data: ${JSON.stringify({ delta: '正在下发地图卡片。' })}\n\n`);
  res.write(`data: ${JSON.stringify({ toolCall: { type: 'spawn_block', blockType: 'demo-map.card' } })}\n\n`);
  res.write('data: [DONE]\n\n');
  res.end();
});

await Promise.all([
  new Promise(r => spaServer.listen(19543, '127.0.0.1', r)),
  new Promise(r => llmServer.listen(19545, '127.0.0.1', r))
]);

const browser = await launchBrowser();

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const requests = [];
  const pageErrors = [];
  page.on('request', req => requests.push(req.url()));
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.goto('http://127.0.0.1:19543/?aiEndpoint=http://127.0.0.1:19545/chat', { waitUntil: 'networkidle' });
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('aiEndpoint'), 'http://127.0.0.1:19545/chat');

  // 1. Zero chat chunk requested on initial load (R10)
  const preChatReqs = requests.filter(u => u.includes('/assets/') && /chat|CopilotDrawer/i.test(u));
  assert.equal(preChatReqs.length, 0);

  // 2. Open CopilotDrawer -> Send real SSE chat -> verify server received ONLY whitelisted & redacted fields
  await page.getByTestId('open-copilot-btn').click();
  await page.getByTestId('copilot-drawer').waitFor({ timeout: 10000 });
  await page.getByTestId('copilot-send-chat').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="copilot-stream-output"]')?.textContent?.includes('[DONE]')
  );
  assert.ok(llmReceivedPayloads.length >= 1, 'Mock LLM server must receive outbound chat payload');
  const sentJson = JSON.stringify(llmReceivedPayloads[0]);
  assert.ok(!sentJson.includes('raw-secret-token-must-redact'), 'Raw accessToken leaked to LLM server!');
  assert.ok(!sentJson.includes('13912345678'), 'Raw phone number leaked to LLM server!');
  assert.ok(sentJson.includes('[REDACTED]'), 'Redacted token marker expected in LLM payload');

  // 3. Tool call spawned demo-map.card -> allowed action works, forbidden action blocked
  await page.getByTestId('ai-block-allowed-btn').waitFor();
  await page.getByTestId('ai-block-allowed-btn').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="ai-block-feedback"]')?.textContent?.includes('113.26')
  );
  await page.getByTestId('ai-block-forbidden-btn').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="ai-block-feedback"]')?.textContent?.includes('无权触发动作')
  );

  // 4. Mid-stream abort & 500 circuit-breaker
  await page.getByTestId('copilot-send-slow').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="copilot-stream-output"]')?.textContent?.includes('Chunk-1')
  );
  await page.getByTestId('copilot-abort-chat').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="copilot-stream-error"]')?.textContent?.includes('STREAM_ABORTED')
  );

  await page.getByTestId('copilot-send-fail').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="copilot-stream-error"]')?.textContent?.includes('HTTP 500')
  );

  // 5. Authorization epoch change dismisses the UI and revokes all outstanding tickets.
  await page.getByTestId('copilot-request-dangerous').click();
  await page.getByTestId('confirm-card').waitFor();
  const oldTicket=await page.evaluate(async()=>{
    const result=await window.__NDS_PLUGIN_HOST__.actions.requestAiAction('demo-map.resetAll',{reason:'epoch-probe'});
    return result.ticket;
  });
  await page.evaluate(() => window.__NDS_AUTH_STORE__.setSession('operator-bob', ['map:admin']));
  await page.getByTestId('confirm-card').waitFor({state:'detached'});
  const rejected=await page.evaluate(async ticket=>{
    try{
      await window.__NDS_PLUGIN_HOST__.actions.confirmAndExecute(ticket.ticketId,{action:ticket.action,input:{reason:'epoch-probe'}});
      return 'UNEXPECTED_EXECUTION';
    }catch(e){return e.message;}
  },oldTicket);
  assert.match(rejected,/unknown confirmation ticket/i);

  // Switch back to alice -> old ticket must still fail; new UI approval succeeds!
  await page.evaluate(() => window.__NDS_AUTH_STORE__.setSession('operator-alice', ['map:read', 'map:admin']));
  const oldStillRejected=await page.evaluate(async ticket=>{
    try{
      await window.__NDS_PLUGIN_HOST__.actions.confirmAndExecute(ticket.ticketId,{action:ticket.action,input:{reason:'epoch-probe'}});
      return false;
    }catch{return true;}
  },oldTicket);
  assert.equal(oldStillRejected,true);
  await page.getByTestId('open-copilot-btn').click();
  await page.getByTestId('copilot-request-dangerous').click();
  await page.getByTestId('confirm-card').waitFor();
  await page.getByTestId('confirm-card-approve').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="copilot-confirm-result"]')?.textContent?.includes('CONFIRMED_OK')
  );
  // New identity starts clean; explicitly create a new card for the unload/placeholder check.
  await page.getByTestId('copilot-spawn-card').click();

  // 6. Unload demo-map -> historical card degrades to unavailable placeholder
  await page.keyboard.press('Escape');
  await expandSideGroup(page, 'workspace');
  await page.getByTestId('nav-item-workspace-workbench').click();
  await page.getByTestId('home-page').waitFor();
  await page.getByTestId('unload-demo-map-btn').first().click();
  await page.waitForFunction(
    () => !document.querySelector('[data-testid="plugin-count-tag"]')?.textContent?.includes('demo-map')
  );
  await page.getByTestId('open-copilot-btn').click();
  await page.getByTestId('ai-block-unavailable').waitFor({ timeout: 5000 });

  assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join(' | ')}`);
  console.log('ALL M4 FULL-CHAIN LLM & AUTH E2E CHECKS PASSED!', {
    preChatReqs: preChatReqs.length,
    llmServerAssertedRedactedPayload: true,
    streamAbortAnd500Degraded: true,
    midConfirmationUserSwitchRejected: true,
    historicalCardDegradedOnUnload: true,
    pageErrors
  });
} finally {
  await browser.close();
  await Promise.all([new Promise(r => spaServer.close(r)), new Promise(r => llmServer.close(r))]);
}
