import { computed, watchEffect, type ObjectDirective } from 'vue';
import { useAuthStore } from '../stores/auth';

export function useAccess(){
  const auth=useAuthStore();
  return {
    ready:computed(()=>auth.accessState.status==='ready'),
    can:auth.can,
    canCapability:auth.canCapability
  };
}

/** Convenience display control only; action/API authorization remains mandatory. */
export function createCanDirective(can:(permission:string)=>boolean):ObjectDirective<HTMLElement,string>{
  const states=new WeakMap<HTMLElement,{stop:()=>void;display:string;priority:string}>();
  function restore(element:HTMLElement){
    const prior=states.get(element);
    if(!prior)return;
    prior.stop();
    if(prior.display)element.style.setProperty('display',prior.display,prior.priority);
    else element.style.removeProperty('display');
    states.delete(element);
  }
  function observe(element:HTMLElement,permission:string){
    restore(element);
    const display=element.style.getPropertyValue('display'),priority=element.style.getPropertyPriority('display');
    const stop=watchEffect(()=>{
      if(typeof permission==='string'&&can(permission)){
        if(display)element.style.setProperty('display',display,priority);
        else element.style.removeProperty('display');
      }else element.style.setProperty('display','none','important');
    },{flush:'sync'});
    states.set(element,{stop,display,priority});
  }
  return {
    mounted(el,binding){observe(el,binding.value);},
    updated(el,binding){if(binding.value!==binding.oldValue)observe(el,binding.value);},
    beforeUnmount:restore
  };
}
