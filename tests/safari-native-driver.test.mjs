import assert from 'node:assert/strict';
import { test } from 'node:test';
import http from 'node:http';
import { driverCommand, openNativeSafari } from './safari-native-driver.mjs';

test('W3C helper reads successful session value and surfaces driver error',async()=>{
 const requests=[];
 const server=http.createServer(async(q,r)=>{
  let body='';for await(const chunk of q)body+=chunk;
  requests.push({method:q.method,url:q.url,body:body?JSON.parse(body):null});
  r.setHeader('Content-Type','application/json');
  if(q.url==='/bad')r.writeHead(400).end(JSON.stringify({value:{error:'invalid argument',message:'invalid fixture'}}));
  else r.end(JSON.stringify({value:{sessionId:'local-test'}}));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 try{
  assert.deepEqual(await driverCommand(origin,'POST','/session',{capabilities:{alwaysMatch:{browserName:'safari'}}}),{sessionId:'local-test'});
  assert.deepEqual(requests[0],{method:'POST',url:'/session',body:{capabilities:{alwaysMatch:{browserName:'safari'}}}});
  await assert.rejects(driverCommand(origin,'GET','/bad'),/invalid fixture/);
  await assert.rejects(driverCommand('https://example.invalid','GET','/status'),/Only local driver/);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
test('non-macOS cannot be reported as native Safari',{skip:process.platform==='darwin'},async()=>{
 await assert.rejects(openNativeSafari(),/Native Safari requires macOS/);
});
