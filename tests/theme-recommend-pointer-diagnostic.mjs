import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {launchBrowser} from './browser-launch.mjs';

const root=path.resolve(process.env.NDS_RECOMMEND_DIST??'dist/spa');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{
  const file=path.join(root,new URL(req.url,'http://127.0.0.1').pathname);
  try{res.setHeader('content-type',mime[path.extname(file)]??'application/octet-stream');res.end(await readFile(file));}
  catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(root,'index.html')));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await launchBrowser();
const colors=[['珙桐绿','#45C58B'],['鸢尾绿','#0ED6CA'],['花丹蓝','#53B1FD'],['百子莲紫','#7A5AF8'],['玉兰粉','#EF45B3'],['豆衫红','#F54343'],['蔷薇红','#FF5479'],['万寿菊橙','#FD853A'],['微信绿','#07C160'],['腾云黑','#262626'],['文旅紫','#623BFF'],['政务红','#EE1C25']];
let failures=0,completed=0;
try{
  const rounds=Number(process.env.NDS_RECOMMEND_ROUNDS??10);
  for(let i=0;i<rounds;i++){
    const page=await browser.newPage({viewport:{width:1920,height:1080}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    let label;
    try{
      await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'networkidle'});
      await page.getByTestId('dashboard-base-page').waitFor();
      await page.getByTestId('theme-studio-open').click();
      await page.getByTestId('studio-tab-color').click();
      await page.getByText('智能推荐',{exact:true}).click();
      await page.evaluate(()=>{
        window.__recommendLog=[];
        for(const type of ['pointerover','pointerout','pointerdown','pointerup','click']){
          document.addEventListener(type,e=>{
            const info=n=>n instanceof Element ? n.tagName+':'+n.className+':'+(n.getAttribute('aria-label')??'') : undefined;
            const popup=document.querySelector('.t-popup:has([aria-label="蔷薇红"])');
            const box=popup?.getBoundingClientRect();
            window.__recommendLog.push({type,x:e.clientX,y:e.clientY,target:info(e.target),related:info(e.relatedTarget),hit:info(document.elementFromPoint(e.clientX,e.clientY)),popup:box&&{x:box.x,y:box.y,w:box.width,h:box.height}});
            if(window.__recommendLog.length>45)window.__recommendLog.shift();
          },true);
        }
      });
      for(const [name,hex] of colors){
        label=name;
        await page.getByRole('button',{name:'官方推荐和场景推荐',exact:true}).hover();
        const option=page.getByRole('button',{name,exact:true});
        await option.click();
        if(process.env.NDS_RECOMMEND_WAIT_CLOSE==='1')await option.waitFor({state:'hidden'});
        await page.waitForTimeout(100);
        assert.equal(await page.evaluate(()=>window.__NDS_LAYOUT_STORE__.adminTheme.effective.brandInput),hex);
        completed++;
      }
      if(process.env.NDS_RECOMMEND_LIFECYCLE==='1'){
        const trigger=page.getByRole('button',{name:'官方推荐和场景推荐',exact:true});
        const option=page.getByRole('button',{name:'蔷薇红',exact:true});
        await trigger.hover();await option.waitFor({state:'visible'});
        await page.mouse.move(1000,800);await option.waitFor({state:'hidden'});
        await trigger.hover();await option.waitFor({state:'visible'});
        await page.getByTestId('studio-cancel').click();await page.getByTestId('theme-studio').waitFor({state:'detached'});
        assert.equal(await page.locator('[aria-label="蔷薇红"]').count(),0);
      }
      assert.deepEqual(errors,[]);
      console.log(JSON.stringify({round:i+1,pass:true,colors:colors.length}));
    }catch(error){
      failures++;
      console.log(JSON.stringify({round:i+1,label,pass:false,error:String(error),trace:await page.evaluate(()=>window.__recommendLog),errors}));
    }finally{await page.close();}
  }
  console.log(JSON.stringify({rounds,completed,failures}));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
if(failures)process.exitCode=1;
