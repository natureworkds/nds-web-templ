<script setup lang="ts">
import { ref } from 'vue';
import { uiLibrary } from 'virtual:ui-adapter';
import { ApiError } from 'quasar-app-extension-nds-request-api';
import { api } from '@/api';

const label = ref('templ');
const busy = ref(false);
const output = ref('尚未发起请求');
async function invoke(kind: 'data' | 'full' | 'error' | 'file'): Promise<void> {
  busy.value = true;
  try {
    if (kind === 'data') {
      const body = await api.demo.example.getEcho({ label: label.value });
      output.value = JSON.stringify({ mode: 'data', body }, null, 2);
    } else if (kind === 'full') {
      const full = await api.demo.example.getEcho({ label: label.value }, { withResponse: true });
      output.value = JSON.stringify(
        {
          mode: 'full',
          body: full.body,
          data: full.data,
          status: full.status,
          header: full.headers.get('x-protocol-fixture')
        },
        null,
        2
      );
    } else if (kind === 'error') {
      await api.demo.example.getFailure();
    } else {
      const full = await api.demo.example.downloadFile({ withResponse: true });
      output.value = JSON.stringify(
        {
          mode: 'file',
          status: full.status,
          size: full.data.size,
          type: full.data.type,
          text: await full.data.text(),
          disposition: full.headers.get('content-disposition')
        },
        null,
        2
      );
    }
  } catch (error) {
    // The generated guard narrows the declared 422 body without casts or handwritten DTOs.
    if (api.demo.example.getFailure.isError(error, 422))
      output.value = JSON.stringify(
        {
          mode: 'error',
          kind: error.kind,
          code: error.errorCode,
          status: error.response.status,
          reason: error.response.body.reason,
          fields: error.response.body.fields
        },
        null,
        2
      );
    else if (ApiError.is(error)) output.value = JSON.stringify(error.toJSON(), null, 2);
    else output.value = error instanceof Error ? error.message : String(error);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <NCard title="生成 API 调用样例" data-testid="request-demo">
    <p>
      当前 UI：
      <span data-testid="request-ui">{{ uiLibrary }}</span>
      。这是独立协议样例，需要显式启动本地夹具；不代表 RuoYi 服务。
    </p>
    <p>业务只传参数。默认保留完整业务响应体；完整模式提供 HTTP 状态/头，错误由宿主展示。</p>
    <NInput v-model:value="label" aria-label="请求参数 label" class="my-12px" />
    <div class="flex flex-wrap gap-8px">
      <NButton :disabled="busy" data-testid="request-data" @click="invoke('data')">读取数据</NButton>
      <NButton :disabled="busy" data-testid="request-full" @click="invoke('full')">读取完整响应</NButton>
      <NButton :disabled="busy" data-testid="request-error" @click="invoke('error')">查看 HTTP 错误</NButton>
      <NButton :disabled="busy" data-testid="request-file" @click="invoke('file')">读取文件</NButton>
    </div>
    <pre class="mt-16px max-h-300px overflow-auto" aria-live="polite" data-testid="request-result">{{ output }}</pre>
  </NCard>
</template>
