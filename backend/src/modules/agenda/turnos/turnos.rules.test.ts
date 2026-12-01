import assert from "node:assert/strict";
import test from "node:test";
import { permiteTransicionEstado } from "./turnos.rules";

test("PENDIENTE can move to APROBADO or CANCELADO, but not COMPLETADO", () => {
  assert.equal(permiteTransicionEstado("PENDIENTE", "APROBADO"), true);
  assert.equal(permiteTransicionEstado("pendiente", "cancelado"), true);
  assert.equal(permiteTransicionEstado("PENDIENTE", "COMPLETADO"), false);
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

test("the transition table matches every allowed and forbidden edge", () => {
  const cases: [string, string, boolean][] = [
    ["PENDIENTE", "APROBADO", true],
    ["PENDIENTE", "CANCELADO", true],
    ["PENDIENTE", "COMPLETADO", false],
    ["PENDIENTE", "PENDIENTE", false],
    ["APROBADO", "CANCELADO", true],
    ["APROBADO", "COMPLETADO", true],
    ["APROBADO", "PENDIENTE", false],
    ["APROBADO", "APROBADO", false],
    ["CANCELADO", "PENDIENTE", false],
    ["CANCELADO", "APROBADO", false],
    ["CANCELADO", "COMPLETADO", false],
    ["COMPLETADO", "PENDIENTE", false],
    ["COMPLETADO", "APROBADO", false],
    ["COMPLETADO", "CANCELADO", false],
  ];
  for (const [actual, destino, esperado] of cases) {
    assert.equal(permiteTransicionEstado(actual, destino), esperado, `${actual} -> ${destino}`);
  }
});
