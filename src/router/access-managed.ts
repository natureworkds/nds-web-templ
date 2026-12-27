import { createHttp, getNdsRequest } from 'quasar-app-extension-nds-request-api';
import type { AccessSnapshot, AuthAdapter } from '@nds/access';
import type { AccessConfig } from '../config/access';

export function readManagedCredential():string|null{
  try{return typeof sessionStorage==='undefined'?null:sessionStorage.getItem('nds-access-token');}catch{return null;}
}

/** Normalized endpoint contract. An enterprise-specific adapter can replace this implementation. */
export function createManagedAccessAdapter(config:Extract<AccessConfig,{mode:'managed'}>,onCredential:(value:string|null)=>void=()=>{}):AuthAdapter{
  return {
    async load(signal){
      const credential=readManagedCredential();
      const snapshot=await createHttp(getNdsRequest()).get<AccessSnapshot>(config.snapshotPath,{origin:config.origin,signal});
      if(signal.aborted||readManagedCredential()!==credential)throw new Error('Authorization credential changed');
      onCredential(credential);
      return snapshot;
    },
    async logout(){
      const prior=typeof sessionStorage==='undefined'?null:sessionStorage.getItem('nds-access-token');
      try{
        await createHttp(getNdsRequest()).post(config.logoutPath,{origin:config.origin});
      }finally{
        // Do not clear a newly authenticated account's replacement credential after late logout.
        if(typeof sessionStorage!=='undefined'&&prior!==null&&sessionStorage.getItem('nds-access-token')===prior)
          sessionStorage.removeItem('nds-access-token');
      }
    }
  };
}
