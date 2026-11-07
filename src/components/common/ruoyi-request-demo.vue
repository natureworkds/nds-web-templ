<script setup lang="ts">
import { ref } from 'vue';
import { uiLibrary } from 'virtual:ui-adapter';
import { ApiError } from 'quasar-app-extension-nds-request-api';
import { api } from '@/api';

const busy = ref(false);
const output = ref('真实 RuoYi：尚未发起请求');
async function invoke(mode: 'captcha' | 'missing' | 'raw' | 'policy'): Promise<void> {
  busy.value = true;
  try {
    if (mode === 'captcha') {
      const full = await api.ruoyi.default.getCaptcha({ withResponse: true });
      output.value = JSON.stringify(
        {
          mode,
          status: full.status,
          code: full.body.code,
          captchaEnabled: full.data.data?.captchaEnabled,
          hasUuid: Boolean(full.data.data?.uuid),
          imageLength: full.data.data?.img?.length ?? 0
        },
        null,
        2
      );
    } else if (mode === 'raw') {
      // Explicit anonymous read-only probe; ordinary protected calls keep inherited authentication.
      const full = await api.ruoyi.default.getCurrentUser({ auth: 'none', responsePolicy: false, withResponse: true });
      output.value = JSON.stringify(
        { mode, status: full.status, code: full.body.code, message: full.data.msg },
        null,
        2
      );
    } else {
      await api.ruoyi.default.getCurrentUser(mode === 'policy' ? { auth: 'none' } : {});
      output.value = JSON.stringify({
        mode,
        unexpected: 'Expected an unauthenticated result; check the active session.'
      });
    }
  } catch (error) {
    output.value = JSON.stringify(
      { mode, ...(ApiError.is(error) ? error.toJSON() : { message: 'Unexpected host failure' }) },
      null,
      2
    );
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <NCard title="真实 RuoYi 生成 API" data-testid="ruoyi-demo">
    <p>
      当前 UI：
      <span data-testid="ruoyi-ui">{{ uiLibrary }}</span>
      。数据来自本机 RuoYi；需要宿主配置 /ruoyi 代理。
    </p>
    <p>只验证公开接口与未登录行为，不代表鉴权成功。401业务码由宿主策略显式处理，原始响应可局部保留。</p>
    <div class="mt-12px flex flex-wrap gap-8px">
      <NButton :disabled="busy" data-testid="ruoyi-captcha" @click="invoke('captcha')">真实验证码</NButton>
      <NButton :disabled="busy" data-testid="ruoyi-missing" @click="invoke('missing')">缺凭据检查</NButton>
      <NButton :disabled="busy" data-testid="ruoyi-raw" @click="invoke('raw')">原始鉴权响应</NButton>
      <NButton :disabled="busy" data-testid="ruoyi-policy" @click="invoke('policy')">宿主业务码策略</NButton>
    </div>
    <pre aria-live="polite" class="mt-16px max-h-300px overflow-auto" data-testid="ruoyi-result">{{ output }}</pre>
  </NCard>
</template>
