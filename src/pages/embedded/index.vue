<template>
  <section class="embedded-resource" data-testid="embedded-resource-page">
    <h2>{{ frame?.label || '嵌入资源不可用' }}</h2>
    <template v-if="frame">
      <div class="embedded-help" role="status" data-testid="embedded-status">
        <span v-if="blocked">嵌入地址被浏览器安全策略阻止。</span>
        <span v-else>若目标页面无法显示，可能不允许嵌入或需要独立登录。</span>
        <t-button v-if="fallbackAllowed" variant="outline" size="small" data-testid="embedded-fallback" @click="openFallback">外部打开</t-button>
      </div>
      <iframe
        :key="frame.id" :src="frame.url" :title="frame.label" :sandbox="frame.sandbox"
        referrerpolicy="no-referrer" loading="lazy"
        allow="camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'; fullscreen 'none'"
        data-testid="embedded-iframe" @error="blocked = true"
      />
    </template>
    <p v-else role="alert" data-testid="embedded-unavailable">该资源未注册或不可用，无法加载。</p>
  </section>
</template>
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { getRuntimeConfig } from '../../config/runtime';
import { useAuthStore } from '../../stores/auth';
import { currentFrame, openTrustedLink } from '../../router/host-navigation';
const route=useRoute(),resources=getRuntimeConfig().navigationResources;
const auth=useAuthStore();
const frame=computed(()=>auth.routeAllowed(route)?currentFrame(resources,route.name,route.params.resourceId):undefined);
const fallbackAllowed=computed(()=>!!frame.value?.fallbackLinkId&&!!auth.resolve({kind:'external',linkId:frame.value.fallbackLinkId}));
const blocked=ref(false);
watch(()=>frame.value?.id,()=>{blocked.value=false;});
function onCsp(event:SecurityPolicyViolationEvent) {
  if(frame.value&&(event.effectiveDirective==='frame-src'||event.effectiveDirective==='child-src'))blocked.value=true;
}
onMounted(()=>document.addEventListener('securitypolicyviolation',onCsp));
onUnmounted(()=>document.removeEventListener('securitypolicyviolation',onCsp));
function openFallback(){if(fallbackAllowed.value&&frame.value?.fallbackLinkId)openTrustedLink(resources,frame.value.fallbackLinkId);}
</script>
<style scoped>
.embedded-resource { display:flex; flex-direction:column; gap:12px; background:var(--td-bg-color-container); padding:16px; border-radius:var(--td-radius-default); }
.embedded-resource h2 { margin:0; font-size:var(--td-font-size-title-large); }
.embedded-help { display:flex; align-items:center; flex-wrap:wrap; gap:12px; color:var(--td-text-color-secondary); }
.embedded-resource iframe { width:100%; min-height:calc(100vh - 230px); border:1px solid var(--td-component-stroke); border-radius:var(--td-radius-default); }
</style>
