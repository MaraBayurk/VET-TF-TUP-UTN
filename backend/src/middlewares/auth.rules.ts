/** Decide si el ID de rol autenticado está dentro de los roles autorizados. */
export const rolEstaAutorizado = (
  idRolUsuario: number | string,
  idsRolesPermitidos: readonly (number | string)[],
): boolean =>
  idsRolesPermitidos.some((idRol) => Number(idRol) === Number(idRolUsuario));
