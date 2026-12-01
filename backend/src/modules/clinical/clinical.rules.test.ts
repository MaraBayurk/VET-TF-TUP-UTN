import assert from 'node:assert/strict';
import test from 'node:test';
import { tipoAtencionRequiereVacunas, validarTurnoParaAtencion } from './clinical.rules';
import { ClinicalServiceError, validarVacunasSegunTipo } from './clinical.service';

const turnoValido = {
  estado_nombre: 'APROBADO',
  id_mascota: 12,
  id_veterinario: 7,
  ya_tiene_atencion: 0,
};

test('only an existing approved appointment for the same pet and veterinarian without attention is accepted', () => {
  assert.equal(validarTurnoParaAtencion(turnoValido, 12, 7), null);
});

test('an unapproved or missing appointment is rejected', () => {
  assert.equal(validarTurnoParaAtencion(null, 12, 7)?.statusCode, 404);
  assert.match(
    validarTurnoParaAtencion({ ...turnoValido, estado_nombre: 'PENDIENTE' }, 12, 7)?.message ?? '',
    /APROBADO/,
  );
  assert.match(
    validarTurnoParaAtencion({ ...turnoValido, estado_nombre: 'CANCELADO' }, 12, 7)?.message ?? '',
    /APROBADO/,
  );
});

test('appointment must match the selected pet and authenticated veterinarian', () => {
  assert.match(validarTurnoParaAtencion(turnoValido, 99, 7)?.message ?? '', /mascota/);
  assert.match(validarTurnoParaAtencion(turnoValido, 12, 99)?.message ?? '', /veterinario/);
});

test('an appointment already linked to a clinical record cannot be reused', () => {
  assert.match(
    validarTurnoParaAtencion({ ...turnoValido, ya_tiene_atencion: 1 }, 12, 7)?.message ?? '',
    /ya posee una atención/,
  );
});

test('the vaccine type is detected case-insensitively', () => {
  assert.equal(tipoAtencionRequiereVacunas('Vacuna'), true);
  assert.equal(tipoAtencionRequiereVacunas('Consulta'), false);
});

test('vaccine consultations require valid vaccine records and normalize optional fields', () => {
  assert.throws(
    () => validarVacunasSegunTipo('Vacuna', []),
    (error) => error instanceof ClinicalServiceError && error.statusCode === 400,
  );
  assert.throws(
    () => validarVacunasSegunTipo('Vacuna', [{ nombre_vacuna: 'Rabia' }]),
    /laboratorio válido/,
  );

  const vacunas = validarVacunasSegunTipo('Vacuna', [{
    nombre_vacuna: '  Rabia ',
    laboratorio: '  Lab Vet ',
    fecha_aplicacion: '2026-11-01',
    proxima_aplicacion: '2027-11-01',
    dosis: '  1 ml ',
  }]);
  assert.equal(vacunas[0].nombre_vacuna, 'Rabia');
  assert.equal(vacunas[0].laboratorio, 'Lab Vet');
  assert.equal(vacunas[0].dosis, '1 ml');
  assert.equal(vacunas[0].proxima_aplicacion, '2027-11-01');
});

test('vaccine dates must be real and the next application cannot be earlier', () => {
  const vacuna = {
    nombre_vacuna: 'Rabia',
    laboratorio: 'Lab Vet',
    fecha_aplicacion: '2026-02-28',
  };
  assert.throws(
    () => validarVacunasSegunTipo('Vacuna', [{ ...vacuna, fecha_aplicacion: '2026-02-30' }]),
    /fecha_aplicacion válida/,
  );
  assert.throws(
    () => validarVacunasSegunTipo('Vacuna', [{ ...vacuna, proxima_aplicacion: '2026-02-27' }]),
    /no puede ser anterior/,
  );
});

test('non-vaccine consultations cannot include vaccine records', () => {
  assert.deepEqual(validarVacunasSegunTipo('Consulta', undefined), []);
  assert.throws(
    () => validarVacunasSegunTipo('Consulta', [{ nombre_vacuna: 'Rabia' }]),
    /Solo se pueden registrar vacunas/,
  );
});
