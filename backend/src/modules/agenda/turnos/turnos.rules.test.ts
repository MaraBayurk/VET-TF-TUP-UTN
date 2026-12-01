import assert from "node:assert/strict";
import test from "node:test";
import { permiteTransicionEstado } from "./turnos.rules";

test("PENDIENTE can move to APROBADO, CANCELADO or COMPLETADO", () => {
  assert.equal(permiteTransicionEstado("PENDIENTE", "APROBADO"), true);
  assert.equal(permiteTransicionEstado("pendiente", "cancelado"), true);
  assert.equal(permiteTransicionEstado("PENDIENTE", "COMPLETADO"), true);
});

test("APROBADO can move only to CANCELADO or COMPLETADO", () => {
  assert.equal(permiteTransicionEstado("APROBADO", "CANCELADO"), true);
  assert.equal(permiteTransicionEstado("APROBADO", "COMPLETADO"), true);
  assert.equal(permiteTransicionEstado("APROBADO", "PENDIENTE"), false);
});

test("CANCELADO and COMPLETADO are terminal states", () => {
  for (const actual of ["CANCELADO", "COMPLETADO"]) {
    for (const destino of ["PENDIENTE", "APROBADO", "CANCELADO", "COMPLETADO"]) {
      assert.equal(permiteTransicionEstado(actual, destino), false);
    }
  }
});

test("unknown states cannot transition", () => {
  assert.equal(permiteTransicionEstado("DESCONOCIDO", "APROBADO"), false);
});
