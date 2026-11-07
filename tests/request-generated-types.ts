import { api } from '../src/api';
import { createGeneratedApi } from '../src/api/factory';
import type { NdsAPI } from 'quasar-app-extension-nds-request-api';

// Compile actual generated signatures; never handwrite DTOs or supply compensating generics.
async function check(instance: NdsAPI, unknownError: unknown) {
  const captcha = await api.ruoyi.default.getCaptcha();
  captcha.code satisfies number | undefined;
  captcha.data?.captchaEnabled satisfies boolean | undefined;
  captcha.data?.img satisfies string | undefined;
  // @ts-expect-error OpenAPI captchaEnabled is a boolean, not a string.
  captcha.data?.captchaEnabled satisfies string;
  // @ts-expect-error Generated operations do not expose caller-selected HTTP methods.
  api.ruoyi.default.getCaptcha({ method: 'POST' });
  const liveFull = await api.ruoyi.default.getCurrentUser({ withResponse: true });
  liveFull.status satisfies 200;
  liveFull.body.code satisfies number | undefined;
  if (api.ruoyi.default.getCurrentUser.isError(unknownError, 401)) {
    unknownError.response.body satisfies string;
  }
  const body = await api.demo.example.getEcho({ label: 'typed' });
  body.data.label satisfies string;
  body.data.source satisfies 'protocol-fixture';
  // @ts-expect-error Response label is a string from OpenAPI.
  body.data.label satisfies number;
  // @ts-expect-error Query label accepts strings, not numbers.
  api.demo.example.getEcho({ label: 42 });
  const full = await api.demo.example.getEcho({}, { withResponse: true });
  full.status satisfies 200;
  full.body.data.label satisfies string;
  full.data.data.label satisfies string;
  full.headers satisfies Headers;
  // @ts-expect-error Default mode returns the body, not HTTP metadata.
  body.headers;
  const file = await api.demo.example.downloadFile();
  file satisfies Blob;
  if (api.demo.example.getFailure.isError(unknownError, 422)) {
    unknownError.response.status satisfies 422;
    unknownError.response.body.fields satisfies string[];
    // @ts-expect-error The declared error reason is a string.
    unknownError.response.body.reason satisfies boolean;
  }
  const bound = createGeneratedApi(instance);
  (await bound.demo.example.getEcho()).data.label satisfies string;
}
void check;
