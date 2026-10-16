import type { Router } from 'vue-router';
import { createProgressGuard } from './progress';
import { createDocumentTitleGuard } from './title';

/** V1 只保留进度和标题守卫，不涉及身份认证。 */
export function createRouterGuard(router: Router) {
  createProgressGuard(router);
  createDocumentTitleGuard(router);
}
