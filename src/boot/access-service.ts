import { createHttp, getNdsRequest } from 'quasar-app-extension-nds-request-api';
import type { AuthorizationProvider, SessionAuthorization } from '@nds/platform-runtime';
import type { DeploymentConfig } from '../config/deployment';

function requireSession(provider:AuthorizationProvider,serviceName:string):SessionAuthorization{
  const scope=provider();
  if(!scope||scope.signal?.aborted)throw new Error('Authorization session unavailable');
  if(!scope.allowUnclassified&&!scope.permissions.includes('service:'+serviceName))
    throw new Error('Missing service permission');
  return scope;
}

function normalizedPath(path:string){
  if(typeof path!=='string'||!path||path.length>2048||path.startsWith('//')||/[\\\x00-\x20\x7f#]/.test(path)||/^[a-z][a-z0-9+.-]*:/i.test(path))
    throw new Error('Invalid logical service path');
  const result=path.startsWith('/')?path:'/'+path;
  const pathname=result.split('?')[0];
  if(/%(?:25|2f|5c|0[0-9a-f]|1[0-9a-f]|7f)/i.test(pathname))throw new Error('Invalid logical service path');
  try{
    if(decodeURIComponent(pathname).split('/').some(segment=>segment==='..'||segment==='.')||decodeURIComponent(pathname).includes('\\'))
      throw new Error('Invalid logical service path');
  }catch{throw new Error('Invalid logical service path');}
  return result;
}

/** Host owns the logical client; cached clients are bound to one authorization epoch, not a token. */
export function createScopedServiceClient(deployment:DeploymentConfig,provider:AuthorizationProvider,serviceName:string){
  const origin=deployment.origins.find(o=>o.tag===serviceName);
  if(!origin)throw new Error('Unknown logical service origin');
  const captured=requireSession(provider,serviceName);
  const authOption=origin.allowAnonymous?{auth:'none' as const}:{};
  function assertCurrent(){
    const current=requireSession(provider,serviceName);
    if(captured.signal?.aborted||current.epoch!==captured.epoch||current.userId!==captured.userId||
      current.tenantId!==captured.tenantId)throw new Error('Authorization session changed');
  }
  return {
    origin,
    async get<T=unknown>(path:string):Promise<T>{
      assertCurrent();
      const result=await createHttp(getNdsRequest()).get<T>(normalizedPath(path),{origin:serviceName,...authOption,signal:captured.signal});
      assertCurrent();
      return result;
    },
    async post<T=unknown>(path:string,body?:unknown):Promise<T>{
      assertCurrent();
      const result=await createHttp(getNdsRequest()).post<T>(normalizedPath(path),{origin:serviceName,json:body,...authOption,signal:captured.signal});
      assertCurrent();
      return result;
    }
  };
}
