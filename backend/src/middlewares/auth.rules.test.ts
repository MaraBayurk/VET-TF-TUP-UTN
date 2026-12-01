import assert from 'node:assert/strict';
import test from 'node:test';
import { rolEstaAutorizado } from './auth.rules';

test('authorization accepts only role IDs resolved from the role catalog', () => {
  assert.equal(rolEstaAutorizado(1, [1, 3]), true);
  assert.equal(rolEstaAutorizado('3', [1, 3]), true);
  assert.equal(rolEstaAutorizado(2, [1, 3]), false);
  assert.equal(rolEstaAutorizado(2, []), false);
});
