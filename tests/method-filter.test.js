import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleMethodName} from '../app/method-filter.js';

test('operators and Ruby plumbing are hidden by default', () => {
  assert.equal(visibleMethodName('+'), false);
  assert.equal(visibleMethodName('!='), false);
  assert.equal(visibleMethodName('puts'), false);
  assert.equal(visibleMethodName('__id__'), false);
  assert.equal(visibleMethodName('map'), true);
  assert.equal(visibleMethodName('upcase'), true);
});

test('the operator switch restores the full mirror', () => {
  assert.equal(visibleMethodName('+', true), true);
  assert.equal(visibleMethodName('puts', true), true);
  assert.equal(visibleMethodName('__id__', true), true);
});
