import http from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

// Explicit local QA fixture. Never started by application boot or normal builds.
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf('--' + name);
  return index < 0 ? fallback : args[index + 1];
};
const port = Number(option('port', '0'));
const ui = option('ui', 'protocol');
const staticRoot = option('static') ? path.resolve(option('static')) : undefined;
const log = path.resolve(option('log', '.workbuddy/dev15/protocol-' + ui + '.json'));
const records = [];
const ruoyi = option('ruoyi-target');
if (ruoyi) {
  const url = new URL(ruoyi);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)
    throw new Error('Invalid explicit RuoYi proxy target');
}
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};
const persist = async () => {
  await mkdir(path.dirname(log), { recursive: true });
  await writeFile(log, JSON.stringify({ ui, records }, null, 2) + '\n');
};
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname.startsWith('/ruoyi/')) {
      if (!ruoyi) {
        res.writeHead(503);
        res.end('Explicit RuoYi target required');
        return;
      }
      if (req.method !== 'GET') {
        res.writeHead(405);
        res.end();
        return;
      }
      const upstream = new URL(url.pathname.slice('/ruoyi'.length) + url.search, ruoyi);
      const response = await fetch(upstream, {
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
        headers: {
          accept: 'application/json',
          ...(req.headers.authorization ? { authorization: req.headers.authorization } : {})
        }
      });
      const body = Buffer.from(await response.arrayBuffer());
      let code;
      try {
        code = JSON.parse(body.toString()).code;
      } catch {
        /* Non-JSON is forwarded unchanged. */
      }
      records.push({
        method: req.method,
        path: url.pathname,
        upstreamPath: upstream.pathname,
        authorizationPresent: Boolean(req.headers.authorization),
        status: response.status,
        businessCode: code
      });
      res.writeHead(response.status, {
        'content-type': response.headers.get('content-type') ?? 'application/octet-stream',
        'x-ruoyi-live-proxy': 'forwarded'
      });
      res.end(body);
      await persist();
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      const record = {
        method: req.method,
        path: url.pathname,
        query: [...url.searchParams],
        authorizationPresent: Boolean(req.headers.authorization)
      };
      records.push(record);
      res.setHeader('x-protocol-fixture', 'templ-v3');
      if (req.method !== 'GET') {
        res.writeHead(405);
        res.end();
        return;
      }
      if (url.pathname === '/api/file') {
        const body = Buffer.from('NDS alpha.6 protocol fixture\n');
        record.status = 200;
        record.bodySha256 = createHash('sha256').update(body).digest('hex');
        res.writeHead(200, {
          'content-type': 'application/octet-stream',
          'content-disposition': 'attachment; filename="example.txt"'
        });
        res.end(body);
      } else {
        const failure = url.pathname === '/api/failure';
        record.status = failure ? 422 : url.pathname === '/api/echo' ? 200 : 404;
        const body = failure
          ? { reason: 'Declared protocol validation failure', fields: ['label'] }
          : { code: 200, data: { label: url.searchParams.get('label') ?? '', source: 'protocol-fixture' } };
        res.writeHead(record.status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(body));
      }
      await persist();
      return;
    }
    if (!staticRoot) {
      res.writeHead(404);
      res.end();
      return;
    }
    if (url.pathname === '/config.js') {
      res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' });
      res.end(
        "window.__NDS_CFG__={requestDemo:true,origins:[{tag:'api',baseURL:window.location.origin+'/api/',timeoutMs:30000}]};"
      );
      return;
    }
    let file = path.resolve(staticRoot, '.' + decodeURIComponent(url.pathname));
    if (file !== staticRoot && !file.startsWith(staticRoot + path.sep)) {
      res.writeHead(403);
      res.end();
      return;
    }
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) {
      if (path.extname(url.pathname) && !req.headers.accept?.includes('text/html')) {
        res.writeHead(404);
        res.end();
        return;
      }
      file = path.join(staticRoot, 'index.html');
    }
    res.writeHead(200, { 'content-type': mime[path.extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(500);
    res.end('Local fixture failure');
  }
});
await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
await persist();
console.log(
  JSON.stringify({ pid: process.pid, ui, url: 'http://127.0.0.1:' + server.address().port, staticRoot, log })
);
let closing = false;
const stop = () => {
  if (closing) return;
  closing = true;
  server.close(() => {
    void persist().then(() => process.exit(0));
  });
  server.closeAllConnections();
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
