export interface TurnoParaAtencion {
  estado_nombre: string;
  id_mascota: number | string;
  id_veterinario: number | string;
  ya_tiene_atencion: number | string;
}

export interface ResultadoValidacionTurno {
  statusCode: number;
  message: string;
}

/** Valida las invariantes de un turno que se asociará a una atención clínica. */
export const validarTurnoParaAtencion = (
  turno: TurnoParaAtencion | null,
  idMascota: number,
  idVeterinario: number,
): ResultadoValidacionTurno | null => {
  if (!turno) {
    return { statusCode: 404, message: 'El turno indicado no existe' };
  }
  if (turno.estado_nombre.trim().toLowerCase() !== 'aprobado') {
    return {
      statusCode: 400,
      message: 'Solo se puede registrar una atención clínica sobre un turno en estado APROBADO',
    };
  }
  if (Number(turno.id_mascota) !== idMascota) {
    return { statusCode: 400, message: 'La mascota indicada no coincide con la mascota del turno' };
  }
  if (Number(turno.id_veterinario) !== idVeterinario) {
    return { statusCode: 400, message: 'El turno seleccionado pertenece a otro veterinario' };
  }
  if (Number(turno.ya_tiene_atencion) === 1) {
    return { statusCode: 400, message: 'El turno indicado ya posee una atención clínica registrada' };
  }
  return null;
};

export const tipoAtencionRequiereVacunas = (nombreTipo: string): boolean =>
  nombreTipo.toLowerCase() === 'vacuna';
