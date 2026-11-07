import { createBusinessResponsePolicy, type OriginConfig } from 'quasar-app-extension-nds-request-api';
import { defineNdsRequestConfig } from 'quasar-app-extension-nds-request-api/quasar';
import { createBearerAuthProvider } from 'quasar-app-extension-nds-request-api/auth';
import { getRuntimeConfig, showConfigurationError } from './config/runtime';

// The AE owns initialization/HMR/destruction. Read browser state only during configure/requests.
export default defineNdsRequestConfig({
  configure() {
    try {
      const deployment = getRuntimeConfig();
      const configured: OriginConfig[] = [...deployment.origins];
      if ((import.meta.env.DEV || deployment.requestDemo) && !configured.some(origin => origin.tag === 'ruoyi'))
        configured.push({ tag: 'ruoyi', baseURL: '/ruoyi/' });
      const origins = configured.map(origin =>
        origin.tag === 'ruoyi'
          ? { ...origin, auth: { fallback: { type: 'http' as const, scheme: 'bearer' as const } } }
          : origin
      );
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
          inheritOrigins: origins.filter(origin => ['api', 'ruoyi'].includes(origin.tag)).map(origin => origin.tag)
        }
      };
    } catch (error) {
      showConfigurationError(error);
      throw error;
    }
  }
});
