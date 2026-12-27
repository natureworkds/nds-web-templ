<template>
  <main class="access-denied" data-testid="access-denied-page">
    <h1>暂时无法访问该页面</h1>
    <p data-testid="access-status">{{ statusText }}</p>
    <button type="button" data-testid="access-refresh" @click="refresh">重新获取权限</button>
    <button type="button" v-if="auth.mode==='managed'" data-testid="access-logout" @click="logout">退出当前会话</button>
  </main>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';
const auth=useAuthStore(),router=useRouter();
const statusText=computed(()=>auth.accessState.status==='loading'?'正在获取权限':
  auth.accessState.status==='error'?'权限服务不可用或返回无效数据':
  auth.accessState.status==='anonymous'?'当前会话已退出，请重新登录':'没有该页面的明确访问授权');
async function refresh(){
  await auth.refresh();
  if(auth.accessState.status==='ready')await router.replace('/');
}
async function logout(){try{await auth.logout();}catch{/* local authorization remains closed */}}
</script>
<style scoped>
.access-denied{max-width:36rem;margin:15vh auto;padding:24px;line-height:1.6}
.access-denied button{margin-right:12px;padding:8px 16px;cursor:pointer}
</style>
