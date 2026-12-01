/** Indica si una mascota pertenece al cliente autenticado. */
export const clienteEsPropietarioMascota = (
  idClienteAutenticado: number | null | undefined,
  idClienteMascota: number | string | null | undefined,
): boolean =>
  idClienteAutenticado !== null &&
  idClienteAutenticado !== undefined &&
  idClienteMascota !== null &&
  idClienteMascota !== undefined &&
  Number(idClienteAutenticado) === Number(idClienteMascota);

/** Solo se admiten nuevas operaciones clínicas o turnos sobre entidades activas. */
export const mascotaYClienteEstanActivos = (
  mascotaActiva: number | string | null | undefined,
  clienteActivo: number | string | null | undefined,
): boolean => Number(mascotaActiva) === 1 && Number(clienteActivo) === 1;
