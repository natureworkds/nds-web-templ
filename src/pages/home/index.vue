<script setup lang="ts">
import { inject, ref } from 'vue';
import { $t } from '@/locales';
import type { NdsAPI } from 'quasar-app-extension-nds-request-api';
import { createRuoyiLocalApi } from './api';
defineOptions({ name: 'Home' });
const isDev = import.meta.env.DEV;
const request = inject<NdsAPI>('nds-request');
const ruoyi = request ? createRuoyiLocalApi(request, { origin: 'ruoyi-local' }) : undefined;
const token = ref(localStorage.getItem('ruoyi-token') ?? '');
const output = ref('尚未发起请求');
function saveToken(): void {
  const value = token.value.trim();
  if (value) localStorage.setItem('ruoyi-token', value);
  else localStorage.removeItem('ruoyi-token');
  output.value = value ? 'Token 已保存；AE 会在每次请求时动态读取。' : 'Token 已清除。';
}
async function getCaptcha(): Promise<void> {
  if (!ruoyi) return;
  try {
    const result = (await ruoyi['验证码操作处理'].getCode({ auth: 'none' })) as {
      captchaEnabled?: boolean;
      uuid?: string;
      img?: string;
    };
    output.value = JSON.stringify(
      { captchaEnabled: result.captchaEnabled, uuid: result.uuid, imageBase64Length: result.img?.length },
      null,
      2
    );
  } catch (error) {
    output.value = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  }
}
async function getUserInfo(): Promise<void> {
  if (!ruoyi) return;
  try {
    const result = await ruoyi['用户信息'].getInfo_6({});
    output.value = JSON.stringify(result, null, 2);
  } catch (error) {
    output.value = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  }
}
</script>

<template>
  <section class="h-full flex-col gap-20px p-24px" data-testid="nds-home">
    <h1 class="text-28px font-600">{{ $t('system.title') }}</h1>
    <p class="text-16px">{{ $t('route.home') }}</p>
    <div class="rounded-12px bg-container p-24px">
      <p>Quasar · Vue · TypeScript</p>
      <p class="mt-12px">V1 基座：静态导航、布局、主题、国际化和独立请求扩展。</p>
    </div>
    <section v-if="isDev" class="rounded-12px bg-container p-24px" data-testid="ruoyi-openapi-panel">
      <h2 class="text-20px font-600">OpenAPI 生成 client 连调</h2>
      <p class="mt-8px">
        函数由 RuoYi OpenAPI 生成；调用端不填写 method 或 URL。认证 provider 从 localStorage 动态读取 Authorization。
      </p>
      <div class="mt-16px flex flex-wrap gap-8px">
        <input
          v-model="token"
          aria-label="RuoYi token"
          placeholder="可选：粘贴 RuoYi Authorization token"
          class="min-w-260px rounded-6px border border-solid border-gray-300 px-12px py-8px"
        />
        <button
          class="rounded-6px bg-primary px-12px py-8px text-white"
          data-testid="ruoyi-save-token"
          @click="saveToken"
        >
          保存 token
        </button>
        <button
          class="rounded-6px bg-primary px-12px py-8px text-white"
          data-testid="ruoyi-get-code"
          @click="getCaptcha"
        >
          获取公开验证码
        </button>
        <button
          class="rounded-6px bg-primary px-12px py-8px text-white"
          data-testid="ruoyi-get-info"
          @click="getUserInfo"
        >
          获取登录用户信息
        </button>
      </div>
      <pre class="mt-16px max-h-300px overflow-auto rounded-6px bg-gray-100 p-12px" data-testid="ruoyi-api-result">{{
        output
      }}</pre>
    </section>
  </section>
</template>
