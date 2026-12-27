import { expect } from '@playwright/test';

export async function readDurableStyle(page, expected, base = '__root__') {
  return page.evaluate(({fields,base}) => {
    const store=window.__NDS_LAYOUT_STORE__;
    const keys=Object.keys(localStorage).filter(key=>key.startsWith('nds:theme:')&&key.endsWith(':'+base+':'+store.activeUserId));
    const pick=record=>Object.fromEntries(fields.map(field=>[field,record[field]]));
    return {visual:pick(store),error:store.persistenceError,records:keys.map(key=>({key,values:pick(JSON.parse(localStorage.getItem(key)))}))};
  },{fields:Object.keys(expected),base});
}

// UI assignment is optimistic; Web Locks commits later. Preserve the actual
// browser reload assertion, and first prove the current scoped record is durable.
export async function waitForDurableStyle(page, expected, label, base = '__root__') {
  const read=()=>readDurableStyle(page,expected,base);
  const before=await read();
  console.log('Durable style before wait',JSON.stringify({label,before}));
  await expect.poll(async()=>{
    const state=await read();
    return {visual:state.visual,error:state.error,records:state.records.map(r=>r.values)};
  },{message:label+' current account record committed'}).toEqual({visual:expected,error:'',records:[expected]});
  console.log('Durable style committed',JSON.stringify({label,state:await read()}));
}
