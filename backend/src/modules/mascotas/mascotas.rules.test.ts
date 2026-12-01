import assert from 'node:assert/strict';
import test from 'node:test';
import { clienteEsPropietarioMascota, mascotaYClienteEstanActivos } from './mascotas.rules';

test('a client can access only a pet belonging to the same client profile', () => {
  assert.equal(clienteEsPropietarioMascota(4, 4), true);
  assert.equal(clienteEsPropietarioMascota(4, '4'), true);
  assert.equal(clienteEsPropietarioMascota(4, 5), false);
});

test('missing profile or ownership data never grants client access', () => {
  assert.equal(clienteEsPropietarioMascota(null, 4), false);
  assert.equal(clienteEsPropietarioMascota(4, null), false);
  assert.equal(clienteEsPropietarioMascota(undefined, undefined), false);
});

test('new operations require both the pet and its client to be active', () => {
  assert.equal(mascotaYClienteEstanActivos(1, 1), true);
  assert.equal(mascotaYClienteEstanActivos('1', '1'), true);
  assert.equal(mascotaYClienteEstanActivos(0, 1), false);
  assert.equal(mascotaYClienteEstanActivos(1, 0), false);
  assert.equal(mascotaYClienteEstanActivos(undefined, 1), false);
});
