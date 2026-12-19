import { defineNdsRequestConfig } from 'quasar-app-extension-nds-request-api/quasar';
import { createBearerAuthProvider } from 'quasar-app-extension-nds-request-api/auth';
import { getM0RuntimeConfig } from './config/runtime';

export default defineNdsRequestConfig({
  configure() {
    const cfg = getM0RuntimeConfig();
    const origins = cfg.origins.map(item => ({
      tag: item.tag,
      baseURL: item.baseURL,
      ...(item.authDomain === 'host-sso'
        ? { auth: { fallback: { type: 'http' as const, scheme: 'bearer' as const } } }
        : {})
    }));
    return {
      origins,
      auth: {
        provider: createBearerAuthProvider({
          readSnapshot() {
            const token = sessionStorage.getItem('nds-m0-sso-token')?.trim();
            return token ? { token } : null;
          }
        }),
        // Only origins explicitly in host-sso inherit Host C's SSO token (R07)
        inheritOrigins: cfg.origins.filter(item => item.authDomain === 'host-sso').map(item => item.tag)
      }
    };
  }
});
