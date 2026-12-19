window.__NDS_M0_CONFIG__ = {
  origins: [
    { tag: 'service-a', baseURL: 'http://127.0.0.1:19533', authDomain: 'host-sso', allowAnonymous: false },
    { tag: 'service-b', baseURL: 'http://127.0.0.1:19534', authDomain: 'third-party-b', allowAnonymous: true }
  ],
  pluginCdnBase: 'http://127.0.0.1:19531',
  aiSseBase: 'http://127.0.0.1:19532',
  allowedPluginOrigins: ['http://127.0.0.1:19531'],
  hostCapabilities: ['canvas-webgl', 'web-worker', 'storage-indexeddb']
};
