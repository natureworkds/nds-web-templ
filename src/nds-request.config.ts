import { createBusinessResponsePolicy, type OriginConfig } from 'quasar-app-extension-nds-request-api';
import { defineNdsRequestConfig } from 'quasar-app-extension-nds-request-api/quasar';
import { createBearerAuthProvider } from 'quasar-app-extension-nds-request-api/auth';
import { getRuntimeConfig, showConfigurationError } from './config/runtime';

export default defineNdsRequestConfig({
  configure() {
    try {
      const deployment = getRuntimeConfig();
      const origins: OriginConfig[] = deployment.origins.map(origin => ({
        tag: origin.tag,
        baseURL: origin.baseURL,
        ...(origin.timeoutMs ? { timeoutMs: origin.timeoutMs } : {}),
        ...(origin.authDomain === 'host-sso'
          ? { auth: { fallback: { type: 'http' as const, scheme: 'bearer' as const } } }
          : {})
      }));
      const ssoOrigins = deployment.origins
        .filter(origin => origin.authDomain === 'host-sso' || (!origin.authDomain && origin.tag === 'api'))
        .map(origin => origin.tag);

      return {
        origins,
        responsePolicies: {
          sources: {
            ruoyi: {
              default: createBusinessResponsePolicy({
                code: '/code',
                success: [200],
                message: '/msg',
                auth: { rejected: [401] }
              })
            }
          }
        },
        auth: {
          provider: createBearerAuthProvider({
            readSnapshot() {
              const token = sessionStorage.getItem('nds-access-token')?.trim();
              return token ? { token } : null;
            }
          }),
          inheritOrigins: ssoOrigins
        }
      };
    } catch (error) {
      showConfigurationError(error);
      throw error;
    }
  }
});
