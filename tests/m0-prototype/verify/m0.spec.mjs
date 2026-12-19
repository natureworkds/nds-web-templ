import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { startM0Servers } from '../mock-server/server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const m0Dir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(m0Dir, '../..');

const require = createRequire(path.join(repoRoot, 'package.json'));
const { chromium } = require('@playwright/test');

async function hashDirectory(dir) {
  const result = {};
  async function walk(cur, prefix = '') {
    const entries = await readdir(cur, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const full = path.join(cur, entry.name);
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) await walk(full, rel);
      else if (entry.isFile()) {
        const buf = await readFile(full);
        result[rel] = createHash('sha256').update(buf).digest('hex');
      }
    }
  }
  await walk(dir);
  return result;
}

const evidence = {
  timestamp: new Date().toISOString(),
  checks: {}
};

const hostSpaDir = path.join(m0Dir, 'host-c/dist/spa');
const hostHashesBefore = await hashDirectory(hostSpaDir);

const servers = await startM0Servers(m0Dir);
const browser = await chromium.launch({
  headless: true,
  channel: process.env.NDS_TEST_CHANNEL || 'chrome'
});

try {
  const context = await browser.newContext();
  const page = await context.newPage();

  const requests = [];
  const pageErrors = [];
  page.on('request', req => requests.push(req.url()));
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.addInitScript(() => {
    sessionStorage.setItem('nds-m0-sso-token', 'm0-host-sso-secret-token');
  });

  await page.goto('http://127.0.0.1:19530/', { waitUntil: 'networkidle' });
  await page.getByTestId('m0-workbench').waitFor();

  // V6a: Before clicking AI button, zero @tdesign-vue-next/chat chunk requested
  const preAiChatRequests = requests.filter(u => /chat|M0AssistantDrawer/i.test(u));
  assert.equal(preAiChatRequests.length, 0, `Expected 0 chat requests before open, got: ${preAiChatRequests.join(', ')}`);

  // V1 & V2a & V3a & V4a: Load Plugin A v1.0.0
  await page.getByTestId('load-a-v1').click();
  await page.getByTestId('plugin-a-panel').waitFor({ timeout: 10000 });
  const versionV1 = await page.getByTestId('plugin-a-version').innerText();
  assert.match(versionV1, /1\.0\.0/);

  const singletonV1 = JSON.parse(await page.getByTestId('singleton-result').innerText());
  assert.equal(singletonV1.ok, true, `V1 singleton check failed: ${JSON.stringify(singletonV1)}`);

  // Wait for Worker + assetsBase meta.json
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="plugin-a-worker-status"]');
    return el && el.textContent?.includes('OK(') && el.textContent?.includes('m0-vector-grid');
  });
  const workerStatus = await page.getByTestId('plugin-a-worker-status').innerText();

  // Check scoped CSS applied to Plugin A panel & NOT leaked to Host C header
  const styleActive = await page.evaluate(() => {
    const panel = document.querySelector('[data-testid="plugin-a-panel"]');
    const header = document.querySelector('.nds-host-header');
    const links = [...document.querySelectorAll('link[data-nds-plugin-id="nds-plugin-map"]')];
    return {
      panelBg: panel ? getComputedStyle(panel).backgroundColor : null,
      headerBg: header ? getComputedStyle(header).backgroundColor : null,
      linkCount: links.length
    };
  });
  assert.equal(styleActive.panelBg, 'rgb(236, 253, 245)');
  assert.equal(styleActive.headerBg, 'rgb(255, 255, 255)');
  assert.ok(styleActive.linkCount >= 1);

  // V5: Load Plugin B, dispatch cross-plugin action + test multi-backend isolation
  await page.getByTestId('load-b').click();
  await page.getByTestId('plugin-b-panel').waitFor({ timeout: 10000 });
  await page.getByTestId('plugin-b-flyto').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="plugin-a-coords"]')?.textContent?.includes('121.5, 31.2')
  );
  const dispatchRes = JSON.parse(
    (await page.getByTestId('plugin-b-dispatch-result').innerText()).replace(/^Dispatch:\s*/, '')
  );
  assert.equal(dispatchRes.success, true);

  await page.getByTestId('plugin-b-call-services').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="plugin-b-service-b"]')?.textContent?.includes('service-b')
  );
  const svcA = JSON.parse((await page.getByTestId('plugin-b-service-a').innerText()).replace(/^Service A:\s*/, ''));
  const svcB = JSON.parse((await page.getByTestId('plugin-b-service-b').innerText()).replace(/^Service B:\s*/, ''));
  assert.equal(svcA.receivedAuth, true);
  assert.equal(svcA.auth, 'Bearer m0-host-sso-secret-token');
  assert.equal(svcB.receivedAuth, false, 'Service B must NOT receive Host C SSO token!');

  // V1b: Hot-swap Plugin A v1.0.0 -> v1.1.0 without rebuilding Host C
  await page.getByTestId('load-a-v11').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="plugin-a-version"]')?.textContent?.includes('1.1.0')
  );
  const singletonV11 = JSON.parse(await page.getByTestId('singleton-result').innerText());
  assert.equal(singletonV11.ok, true, `V1.1.0 singleton check failed: ${JSON.stringify(singletonV11)}`);
  const disposeAfterSwap = Number(await page.getByTestId('dispose-count-a').innerText());
  assert.ok(disposeAfterSwap >= 1, 'Previous v1.0.0 instance should be disposed after atomic swap');

  // V2b: Version-conflict build singleton check
  await page.getByTestId('load-a-conflict').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="plugin-a-version"]')?.textContent?.includes('1.2.0')
  );
  const singletonConflict = JSON.parse(await page.getByTestId('singleton-result').innerText());
  assert.equal(singletonConflict.ok, true, `Conflict singleton check failed: ${JSON.stringify(singletonConflict)}`);

  // V3b: Unload Plugin A -> verify <link> removed & zero residue
  await page.getByTestId('unload-a').click();
  await page.getByTestId('slot-map-empty').waitFor();
  const remainingLinks = await page.evaluate(
    () => document.querySelectorAll('link[data-nds-plugin-id="nds-plugin-map"]').length
  );
  assert.equal(remainingLinks, 0, 'Expected 0 residual <link> elements after unload');

  // V4b: Tampered SRI & missing capability pre-check rejection
  await page.getByTestId('load-bad-sri').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="last-error"]')?.textContent?.includes('Integrity mismatch')
  );
  const sriErr = await page.getByTestId('last-error').innerText();

  await page.getByTestId('load-bad-cap').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="last-error"]')?.textContent?.includes('Missing required host capability')
  );
  const capErr = await page.getByTestId('last-error').innerText();

  // V6b: Open AI Assistant -> lazy-load @tdesign-vue-next/chat -> SSE stream -> abort -> fault circuit-breaker
  await page.getByTestId('open-ai-btn').click();
  await page.getByTestId('ai-drawer-body').waitFor({ timeout: 10000 });
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="ai-engine-status"]')?.textContent?.includes('READY')
  );
  const postAiChatRequests = requests.filter(u => /chat|M0AssistantDrawer/i.test(u));
  assert.ok(postAiChatRequests.length > 0, 'Expected lazy-loaded AI drawer/chat chunks after open');

  await page.getByTestId('ai-send-normal').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="ai-stream-output"]')?.textContent?.includes('[COMPLETED]')
  );
  const aiNormalOut = await page.getByTestId('ai-stream-output').innerText();
  assert.match(aiNormalOut, /Hello NDS 3\.0 AI!/);

  await page.getByTestId('ai-send-slow').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="ai-stream-output"]')?.textContent?.includes('Slow-1')
  );
  await page.getByTestId('ai-abort-btn').click();
  await page.getByTestId('ai-error-banner').waitFor();
  const abortBanner = await page.getByTestId('ai-error-banner').innerText();
  assert.equal(abortBanner, 'STREAM_ABORTED');

  await page.getByTestId('ai-send-fail').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="ai-error-banner"]')?.textContent?.includes('HTTP 500')
  );
  const failBanner = await page.getByTestId('ai-error-banner').innerText();

  // Verify Host C remains 100% healthy after AI fault (reload Plugin A v1.0.0)
  await page.keyboard.press('Escape');
  await page.getByTestId('load-a-v1').click();
  await page.getByTestId('plugin-a-panel').waitFor({ timeout: 10000 });

  // V1c: Verify Host C dist/spa SHA-256 unchanged
  const hostHashesAfter = await hashDirectory(hostSpaDir);
  assert.deepEqual(hostHashesAfter, hostHashesBefore, 'Host C build artifact hashes changed!');
  assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join(' | ')}`);

  evidence.checks = {
    V1_hostDigestUnchanged: {
      ok: true,
      fileCount: Object.keys(hostHashesAfter).length,
      indexHtmlSha256: hostHashesAfter['index.html']
    },
    V2_sharedSingletons: {
      normal_v100: singletonV1,
      hotSwap_v110: singletonV11,
      conflict_v120: singletonConflict
    },
    V3_cssScopeAndUnload: {
      active: styleActive,
      remainingLinksAfterUnload: remainingLinks
    },
    V4_assetsAndPrechecks: {
      workerStatus,
      sriRejected: sriErr,
      capabilityRejected: capErr
    },
    V5_crossPluginAndMultiOrigin: {
      dispatchRes,
      serviceA: svcA,
      serviceB: svcB
    },
    V6_aiLazyAndCircuitBreaker: {
      preAiChatRequests: preAiChatRequests.length,
      postAiChatRequests: postAiChatRequests.length,
      normalOutput: aiNormalOut.trim(),
      abortBanner,
      failBanner
    },
    pageErrors
  };

  await mkdir(path.join(m0Dir, '.artifacts'), { recursive: true });
  await writeFile(path.join(m0Dir, '.artifacts/m0-evidence.json'), JSON.stringify(evidence, null, 2) + '\n');
  console.log('ALL M0 CHECKS PASSED (V1-V6)!\n' + JSON.stringify(evidence.checks, null, 2));
} finally {
  await browser.close();
  await servers.close();
}
