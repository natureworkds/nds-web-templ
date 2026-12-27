// Deployment-owned API configuration. Edit this file, then refresh the application.
// No request or SSE/WebSocket connection is opened by configuration/initialization.
window['__NDS_CFG__'] = {
  requestDemo: false,
  // Explicit synthetic template mode; production must configure a managed authorization adapter.
  access: { mode: 'demo' },
  origins: [
    {
      tag: 'api',
      baseURL: window.location.origin + '/api/',
      timeoutMs: 30000,
      authDomain: 'host-sso',
      refreshStrategy: 'host',
      allowAnonymous: false
    }
  ],
  allowedPluginOrigins: [window.location.origin],
  hostCapabilities: ['canvas-webgl', 'web-worker', 'storage-indexeddb'],
  assetPolicy: { mode: 'local' },
  navigationResources: { allowedOrigins: [], frames: {}, links: {} }
};
