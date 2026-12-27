import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import { createAccessRuntime, type AccessRuntime, type AccessState, type AuthAdapter, type RouteGrant } from '@nds/access';
import type { SessionAuthorization } from '@nds/platform-runtime';
import type { AccessConfig } from '../config/access';
import type { NavigationResources } from '../config/navigation-resources';
import type { AccessCatalog } from '../router/access-catalog';
import { isRouteAuthorized, type RouteIdentity } from '../router/access-navigation';
import { createDemoAccessAdapter } from '../router/access-demo';
import { createManagedAccessAdapter, readManagedCredential } from '../router/access-managed';

const DEMO_USER_STORAGE_KEY = 'nds:demo-user-id';
function readInitialDemoUserId(): string {
  if (typeof window === 'undefined') return 'operator-alice';
  try { return window.sessionStorage.getItem(DEMO_USER_STORAGE_KEY) ?? 'operator-alice'; }
  catch { return 'operator-alice'; }
}
function defaultPermissionsFor(id: string): string[] {
  if (id === 'operator-alice') return ['map:read', 'map:admin'];
  return id ? ['map:read'] : [];
}

export const useAuthStore = defineStore('nds-auth', () => {
  const accessState = shallowRef<AccessState>({ status:'idle',epoch:0,snapshot:null });
  const mode = ref<AccessConfig['mode']>('disabled');
  const profileUserId = ref('');
  const sessionIdentity=ref('');
  const sessionRevision = ref(0);
  let demoUserId = '';
  let demoPermissions: string[] = [];
  let demoRevision = 0;
  let runtime: AccessRuntime|undefined;
  let catalog:AccessCatalog|undefined;
  let adapter:AuthAdapter|undefined;
  let unsubscribe:(()=>void)|undefined;
  let sessionController=new AbortController();
  let scopeEpoch=-1;
  let managedCredential:string|null=null;
  const credentialCurrent=()=>mode.value!=='managed'||managedCredential===readManagedCredential();

  const userId = computed(()=>accessState.value.snapshot?.userId==='guest'&&mode.value==='demo'?'':accessState.value.snapshot?.userId??'');
  const permissions = computed(()=>accessState.value.snapshot?.permissions??[]);
  const tenantId = computed(()=>accessState.value.snapshot?.tenantId);
  function setProfile(id:string,force=false){
    if(id!==profileUserId.value||force){
      profileUserId.value=id;
      sessionRevision.value++;
    }
  }
  function prepare(config:AccessConfig){
    mode.value=config.mode;
    if(config.mode==='demo'){
      demoUserId=readInitialDemoUserId();
      demoPermissions=defaultPermissionsFor(demoUserId);
      setProfile(demoUserId);
      sessionIdentity.value='demo:'+demoUserId;
    }
  }

  async function initialize(config:AccessConfig,nextCatalog:AccessCatalog,resources:NavigationResources){
    catalog=nextCatalog;
    unsubscribe?.();
    runtime?.dispose();
    sessionController.abort();
    scopeEpoch=-1;
    managedCredential=null;
    prepare(config);
    adapter=config.mode==='demo'
      ?createDemoAccessAdapter(nextCatalog,resources,()=>({userId:demoUserId,permissions:demoPermissions,revision:demoRevision}))
      :config.mode==='managed'
        ?createManagedAccessAdapter(config,credential=>{managedCredential=credential;})
        :{async load(){throw new Error('No authorization adapter configured');},async logout(){}};
    runtime=createAccessRuntime(nextCatalog.registry,adapter);
    unsubscribe=runtime.subscribe(state=>{
      if(state.epoch!==scopeEpoch){
        sessionController.abort();
        sessionController=new AbortController();
        scopeEpoch=state.epoch;
      }
      if(state.status==='anonymous'||state.status==='error')sessionController.abort();
      // Managed authorization revocation also closes account-scoped theme/resources.
      if(mode.value==='managed'){
        const snap=state.snapshot;
        const key=snap?'managed:'+JSON.stringify([snap.tenantId??null,snap.userId]):'';
        setProfile(key);
        if(state.status!=='loading')sessionIdentity.value=key;
      }
      accessState.value=state;
    });
    return runtime.refresh();
  }

  /** Synthetic demo only; not an IAM login or arbitrary grant setter in managed mode. */
  function setSession(nextUserId:string,nextPermissions:string[]){
    if(mode.value!=='demo'||!runtime||!adapter)return;
    demoUserId=nextUserId;
    demoPermissions=nextUserId?[...nextPermissions]:[];
    demoRevision++;
    try{window.sessionStorage.setItem(DEMO_USER_STORAGE_KEY,nextUserId);}catch{/* storage unavailable */}
    setProfile(demoUserId,true);
    sessionIdentity.value='demo:'+demoUserId;
    return runtime.replaceAdapter(adapter);
  }
  function refresh(){return runtime?.refresh();}
  async function logout(){
    if(mode.value==='demo'){await setSession('',[]);return;}
    await runtime?.logout();
  }
  function dispose(){runtime?.dispose();unsubscribe?.();unsubscribe=undefined;runtime=undefined;adapter=undefined;}
  function can(permission:string){void accessState.value;return credentialCurrent()&&(runtime?.can(permission)??false);}
  /** Framework capabilities are explicitly available in the synthetic template mode only. */
  function canCapability(permission:string){return mode.value==='demo'||can(permission);}
  function authorization():SessionAuthorization|null{
    const state=accessState.value;
    if(state.status!=='ready'||sessionController.signal.aborted||!credentialCurrent())return null;
    return {
      epoch:state.epoch,userId:state.snapshot.userId,tenantId:state.snapshot.tenantId,
      permissions:state.snapshot.permissions,signal:sessionController.signal,
      allowUnclassified:mode.value==='demo'
    };
  }
  function resolve(grant:RouteGrant){void accessState.value;return credentialCurrent()?runtime?.resolve(grant):undefined;}

  function routeAllowed(route:RouteIdentity){
    void accessState.value;
    return !!catalog&&isRouteAuthorized(route,catalog,resolve,mode.value==='demo');
  }

  return {accessState,mode,userId,tenantId,profileUserId,sessionIdentity,sessionRevision,permissions,prepare,initialize,setSession,refresh,logout,dispose,can,canCapability,authorization,resolve,routeAllowed};
});
