import { defineNdsRequestConfig } from 'quasar-app-extension-nds-request-api/quasar';
import { createBearerAuthProvider } from 'quasar-app-extension-nds-request-api/auth';
import { getRuntimeConfig, showConfigurationError } from './config/runtime';

// The AE owns initialization/HMR/destruction. Read browser state only during configure/requests.
export default defineNdsRequestConfig({
  configure() {
    try {
      const { origins } = getRuntimeConfig();
      return {
        origins,
        auth: {
          provider: createBearerAuthProvider({
            readSnapshot() {
              const token = sessionStorage.getItem('nds-access-token')?.trim();
              return token ? { token } : null;
            }
          }),
          inheritOrigins: ['api']
        }
      };
    } catch (error) {
      showConfigurationError(error);
      throw error;
    }
  }
});
