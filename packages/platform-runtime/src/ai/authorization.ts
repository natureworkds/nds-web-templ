/** Product-neutral authorization port. A host can supply its own immutable session snapshot. */
export interface SessionAuthorization {
  readonly userId:string;
  readonly tenantId?:string;
  readonly epoch:number;
  readonly permissions:readonly string[];
  readonly signal?:AbortSignal;
  /** Explicitly synthetic/standalone scenarios may allow undeclared capabilities. */
  readonly allowUnclassified?:boolean;
}
export type AuthorizationProvider=()=>SessionAuthorization|null;

export interface CapturedAuthorization {
  readonly userId:string;
  readonly permissions:readonly string[];
  readonly session?:SessionAuthorization;
  readonly key:string;
}

export function authorizationKey(session:SessionAuthorization):string{
  return JSON.stringify([session.epoch,session.userId,session.tenantId??null]);
}

export function captureAuthorization(
  provider:AuthorizationProvider|undefined,
  claimedUserId:string|undefined,
  legacyUser:()=>string|undefined,
  legacyPermissions:()=>readonly string[]
):CapturedAuthorization{
  if(!provider){
    const userId=claimedUserId??legacyUser()??'anonymous';
    return {userId,permissions:legacyPermissions(),key:JSON.stringify([userId])};
  }
  const session=provider();
  if(!session||session.signal?.aborted||!session.userId)throw new Error('Authorization session unavailable');
  if(claimedUserId!==undefined&&claimedUserId!==session.userId)
    throw new Error('Authorization user mismatch');
  const captured=Object.freeze({...session,permissions:Object.freeze([...session.permissions])});
  return {userId:captured.userId,permissions:captured.permissions,session:captured,key:authorizationKey(captured)};
}

export function assertAuthorizationCurrent(captured:CapturedAuthorization,provider?:AuthorizationProvider):void{
  if(!provider)return;
  const live=provider();
  if(!live||live.signal?.aborted||captured.session?.signal?.aborted||authorizationKey(live)!==captured.key||
    live.allowUnclassified!==captured.session?.allowUnclassified||live.permissions.length!==captured.permissions.length||
    live.permissions.some((code,index)=>code!==captured.permissions[index]))
    throw new Error('Authorization session changed');
}

export function capabilityAllowed(provider:AuthorizationProvider|undefined,code:string):boolean{
  if(!provider)return true;
  const session=provider();
  return !!session&&!session.signal?.aborted&&(session.allowUnclassified===true||session.permissions.includes(code));
}

/** Guard inherited capability ports when an async action/provider retains its call context. */
export function guardedPluginContext(ctx:import('@nds/plugin-sdk').NdsPluginContext,guard:()=>void):import('@nds/plugin-sdk').NdsPluginContext{
  return {
    ...ctx,
    getRequestClient(serviceName:string){guard();return ctx.getRequestClient(serviceName) as never;},
    actions:{
      dispatch(name,input){guard();return ctx.actions.dispatch(name,input);},
      dispatchDynamic(name,input,schema){guard();return ctx.actions.dispatchDynamic(name,input,schema);}
    },
    events:{
      emit(event,payload){guard();ctx.events.emit(event,payload);},
      on(event,handler){guard();return ctx.events.on(event,handler);}
    },
    ai:{
      openAssistant(prompt){guard();ctx.ai.openAssistant(prompt);},
      provideContext(provider){guard();ctx.ai.provideContext(provider);}
    },
    onDispose(cleanup){guard();ctx.onDispose(cleanup);}
  };
}
