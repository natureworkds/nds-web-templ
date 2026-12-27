import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png'};
export async function serveProductDist(dist,base='/'){
  assert.ok(base.startsWith('/')&&base.endsWith('/')&&!base.includes('..'),'Invalid test deployment base');
  const root=path.resolve(dist);
  const server=http.createServer(async(req,res)=>{
    const u=new URL(req.url,'http://127.0.0.1');
    if(!u.pathname.startsWith(base)){res.writeHead(404).end();return;}
    const relative=u.pathname.slice(base.length)||'index.html';
    const file=path.resolve(root,relative);
    if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    try{const bytes=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(bytes);}
    catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(root,'index.html')));}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  return {server,origin,appURL:origin+base};
}
