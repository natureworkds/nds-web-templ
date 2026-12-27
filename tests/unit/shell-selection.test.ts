import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selectShell } from '../../src/config/shell-selection.ts';

test('trusted local implementation IDs preserve built-in capabilities and legacy product redirects',()=>{
  assert.deepEqual(selectShell({},'hybrid'),{kind:'render',id:'admin',capability:'admin'});
  assert.deepEqual(selectShell({},'screen'),{kind:'render',id:'screen',capability:'screen'});
  assert.deepEqual(selectShell({shell:'blank'},'screen'),{kind:'render',id:'blank',capability:'blank'});
  assert.deepEqual(selectShell({shell:'blank',shellId:'portal'},'hybrid'),{kind:'render',id:'portal',capability:'blank'});
  assert.deepEqual(selectShell({shell:'blank',shellId:'portal'},'admin'),{kind:'render',id:'portal',capability:'blank'});
  assert.deepEqual(selectShell({shell:'admin'},'screen'),{kind:'redirect',routeName:'screen-command'});
  assert.deepEqual(selectShell({shell:'screen'},'admin'),{kind:'redirect',routeName:'dashboard-base'});
});
test('reject unknown, mismatched, remote implementation IDs and unsupported custom products',()=>{
  for(const [meta,product] of [
    [{shell:'other'},'hybrid'],
    [{shell:'blank',shellId:'https://example.com/module.js'},'hybrid'],
    [{shell:'blank',shellId:'unknown'},'hybrid'],
    [{shell:'admin',shellId:'portal'},'hybrid'],
    [{shell:'screen',shellId:'admin'},'screen'],
    [{shell:'blank',shellId:'portal'},'screen'],
    [{shellId:'portal'},'hybrid'],
    [{shell:'blank',shellId:null},'hybrid'],
    [{shell:null},'hybrid']
  ] as const)assert.deepEqual(selectShell(meta,product),{kind:'reject'});
});
