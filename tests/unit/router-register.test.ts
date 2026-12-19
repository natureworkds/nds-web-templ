import assert from 'node:assert/strict';
import test from 'node:test';
import { createMemoryHistory, createRouter } from 'vue-router';
import { registerNdsRoutes } from '../../src/router/register.ts';

const Dummy = { template: '<div />' };

test('registerNdsRoutes: registers valid routes and rejects duplicate name or conflicting path', () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [] });

  const removers = registerNdsRoutes(router, [
    { path: '/', name: 'home', component: Dummy },
    { path: '/detail/:id', name: 'detail', component: Dummy }
  ]);
  assert.equal(removers.length, 2);
  assert.equal(router.hasRoute('home'), true);

  assert.throws(
    () => registerNdsRoutes(router, [{ path: '/other', name: 'home', component: Dummy }]),
    /Duplicate route name/
  );

  assert.throws(
    () => registerNdsRoutes(router, [{ path: '/detail/:id', name: 'detail-2', component: Dummy }]),
    /Conflicting route path/
  );
});
