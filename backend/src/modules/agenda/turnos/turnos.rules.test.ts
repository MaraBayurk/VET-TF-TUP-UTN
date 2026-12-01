import assert from "node:assert/strict";
import test from "node:test";
import {
  calcularHorariosDisponibles,
  esBloqueValido,
  permiteTransicionEstado,
} from "./turnos.rules";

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

test("a requested appointment must align with a configured interval and fit the shift", () => {
  const franjas = [
    { hora_inicio: "09:00:00", hora_fin: "10:00:00", intervalo_minutos: 30 },
  ];

  assert.equal(esBloqueValido("09:00:00", franjas), true);
  assert.equal(esBloqueValido("09:30:00", franjas), true);
  assert.equal(esBloqueValido("09:15:00", franjas), false);
  assert.equal(esBloqueValido("09:30:00", [
    { ...franjas[0], hora_fin: "09:45:00" },
  ]), false);
  assert.equal(esBloqueValido("09:00:00", [
    { ...franjas[0], intervalo_minutos: 0 },
  ]), false);
});

test("availability is segmented by interval and removes overlapping reservations", () => {
  const franjas = [
    { hora_inicio: "09:00:00", hora_fin: "10:30:00", intervalo_minutos: 30 },
  ];
  const reservas = [{ hora_inicio: "09:30:00", intervalo_minutos: 30 }];

  assert.deepEqual(
    calcularHorariosDisponibles(franjas, reservas, {
      esHoy: false,
      horaActual: "08:00:00",
    }),
    ["09:00:00", "10:00:00"],
  );
});

test("availability excludes past slots today and preserves configured shift order", () => {
  const franjas = [
    { hora_inicio: "09:00:00", hora_fin: "10:00:00", intervalo_minutos: 30 },
    { hora_inicio: "10:00:00", hora_fin: "11:00:00", intervalo_minutos: 30 },
  ];

  assert.deepEqual(
    calcularHorariosDisponibles(franjas, [], {
      esHoy: true,
      horaActual: "09:30:00",
    }),
    ["10:00:00", "10:30:00"],
  );
});
