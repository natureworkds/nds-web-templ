import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
}

function listen(server, port) {
  return new Promise(resolve => server.listen(port, '127.0.0.1', () => resolve(server)));
}

export async function startM0Servers(baseDir) {
  const hostSpaDir = path.join(baseDir, 'host-c/dist/spa');
  const pluginADist = path.join(baseDir, 'plugin-a/dist');
  const pluginBDist = path.join(baseDir, 'plugin-b/dist');

  // :19530 Host C static SPA
  const hostServer = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const rel = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
    const file = path.join(hostSpaDir, rel);
    try {
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    } catch {
      const fallback = await readFile(path.join(hostSpaDir, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fallback);
    }
  });

  // :19531 Remote Plugin CDN (includes tampered SRI and missing-cap test manifests)
  const cdnServer = http.createServer(async (req, res) => {
    setCors(res);
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const parts = url.pathname.replace(/^\/+/, '').split('/');
    const bucket = parts[0];
    const rest = parts.slice(1).join('/');

    try {
      if (bucket === 'plugin-a-bad-sri' && rest === 'manifest.json') {
        const raw = JSON.parse(await readFile(path.join(pluginADist, 'plugin-a-v100/manifest.json'), 'utf8'));
        raw.integrity = 'sha256-TAMPERED00000000000000000000000000000000000=';
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify(raw));
      }
      if (bucket === 'plugin-a-bad-cap' && rest === 'manifest.json') {
        const raw = JSON.parse(await readFile(path.join(pluginADist, 'plugin-a-v100/manifest.json'), 'utf8'));
        raw.requiredHostCapabilities = ['canvas-webgl', 'quantum-gpu-nonexistent'];
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify(raw));
      }
      const root = bucket.startsWith('plugin-b') ? pluginBDist : pluginADist;
      const file = path.join(root, bucket, rest);
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404).end('Not Found');
    }
  });

  // :19532 Mock AI SSE server
  const aiServer = http.createServer((req, res) => {
    setCors(res);
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const mode = url.searchParams.get('mode') || 'normal';
    if (mode === 'fail') {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'Mock AI upstream 500' }));
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive'
    });
    const chunks = mode === 'slow' ? ['Slow-1 ', 'Slow-2 ', 'Slow-3 ', 'Slow-4'] : ['Hello ', 'NDS ', '3.0 ', 'AI!'];
    const delay = mode === 'slow' ? 400 : 30;
    let idx = 0;
    const timer = setInterval(() => {
      if (res.writableEnded) return clearInterval(timer);
      if (idx < chunks.length) {
        res.write(`data: ${JSON.stringify({ delta: chunks[idx] })}\n\n`);
        idx += 1;
      } else {
        res.write('data: [DONE]\n\n');
        clearInterval(timer);
        res.end();
      }
    }, delay);
    req.on('close', () => clearInterval(timer));
  });

  // :19533 Service A (same SSO domain)
  const svcAServer = http.createServer((req, res) => {
    setCors(res);
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    const auth = req.headers.authorization || null;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ service: 'service-a', receivedAuth: Boolean(auth), auth }));
  });

  // :19534 Service B (independent 3rd-party domain)
  const svcBServer = http.createServer((req, res) => {
    setCors(res);
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    const auth = req.headers.authorization || null;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ service: 'service-b', receivedAuth: Boolean(auth), auth }));
  });

  const servers = await Promise.all([
    listen(hostServer, 19530),
    listen(cdnServer, 19531),
    listen(aiServer, 19532),
    listen(svcAServer, 19533),
    listen(svcBServer, 19534)
  ]);

  return {
    async close() {
      await Promise.all(servers.map(s => new Promise(r => s.close(() => r()))));
    }
  };
}
