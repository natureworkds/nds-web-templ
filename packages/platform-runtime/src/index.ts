export { createPluginHost, type PluginHost, type PluginHostDeps, type InstallOptions } from './plugins/plugin-host.js';
export { createActionDispatcher, type ActionDispatcher, type ActionDispatcherOptions, type ActionAuditRecord } from './ai/action-dispatcher.js';
export { createBlockRegistry, type BlockRegistry } from './ai/block-registry.js';
export { createContextHub, type ContextHub } from './ai/context-hub.js';
export { createConfirmationStore, computeParamsHash, type ConfirmationTicket } from './ai/confirmation.js';

export type { SessionAuthorization, AuthorizationProvider } from './ai/authorization.js';
