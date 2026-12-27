import { launchBrowser } from './browser-launch.mjs';
import { openUpstreamWidget, selectUpstreamPreset, setOfficialSize } from './e2e/theme-upstream-widget.mjs';

const browser=await launchBrowser();
const rounds=Number(process.env.NDS_SLIDER_ROUNDS??10);
let failures=0;
try{
  for(let i=0;i<rounds;i++) for(const preset of ['tdesign-default','tencent-cloud']){
    const official=await openUpstreamWidget(browser),page=official.page;
    try{
      await page.evaluate(()=>{
        window.__sliderPointerLog=[];
        for(const type of ['pointerdown','pointermove','pointerup','mousedown','mousemove','mouseup']){
          document.addEventListener(type,e=>{
            if(!e.buttons&&!['pointerup','mouseup'].includes(type))return;
            const chain=e.composedPath().filter(n=>n instanceof Element);
            const roots=chain.map(n=>n.getRootNode()).filter(n=>n instanceof ShadowRoot);
            const rect=roots.map(r=>r.querySelector('.panel__size-slider .t-slider__button-wrapper')).find(Boolean)?.getBoundingClientRect();
            const hit=document.elementFromPoint(e.clientX,e.clientY);
            window.__sliderPointerLog.push({type,buttons:e.buttons,x:e.clientX,y:e.clientY,target:e.target?.className?.baseVal??e.target?.className,hit:hit?.className?.baseVal??hit?.className,path:chain.slice(0,7).map(n=>n.tagName+':'+(n.className?.baseVal??n.className)),handle:rect&&{x:rect.x,y:rect.y,width:rect.width,height:rect.height}});
            if(window.__sliderPointerLog.length>35)window.__sliderPointerLog.shift();
          },true);
        }
      });
      if(preset==='tencent-cloud')await selectUpstreamPreset(page,preset);
      await page.locator('.switch-tabs').getByText('尺寸',{exact:true}).click();
      await page.getByText(preset==='tdesign-default'?'组件大小':'组件左右边距',{exact:true}).click();
      await page.getByText(preset==='tdesign-default'?'comp-size-m':'comp-paddingLR-xs',{exact:true}).click();
      await setOfficialSize(page,preset==='tdesign-default'?36:17,preset==='tdesign-default'?'--td-size-10':'--td-size-2');
      console.log(JSON.stringify({round:i+1,preset,pass:true}));
    }catch(error){
      failures++;
      const trace=await page.evaluate(()=>window.__sliderPointerLog);
      console.log(JSON.stringify({round:i+1,preset,pass:false,error:String(error),trace}));
    }finally{await official.context.close();}
  }
}finally{await browser.close();}
console.log(JSON.stringify({rounds,cases:rounds*2,failures}));
if(failures)process.exitCode=1;
