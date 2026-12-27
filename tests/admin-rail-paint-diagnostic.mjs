import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {launchBrowser} from './browser-launch.mjs';
import {verifyAdminRailGeometry} from './e2e/admin-rail-geometry.mjs';

const root=path.resolve(process.env.NDS_RAIL_DIST??'dist/spa');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{
  const file=path.join(root,new URL(req.url,'http://127.0.0.1').pathname);
  try{res.setHeader('content-type',mime[path.extname(file)]??'application/octet-stream');res.end(await readFile(file));}
  catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(root,'index.html')));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await launchBrowser();
let failures=0;
try{
  for(let i=0;i<Number(process.env.NDS_RAIL_ROUNDS??3);i++){
    try{await verifyAdminRailGeometry(browser,'http://127.0.0.1:'+server.address().port,{geometryOnly: process.env.NDS_RAIL_FULL_CONTROL !== '1'});console.log(JSON.stringify({round:i+1,pass:true}));}
    catch(error){failures++;console.error(JSON.stringify({round:i+1,pass:false,error:String(error)}));}
  }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
if(failures)process.exitCode=1;
