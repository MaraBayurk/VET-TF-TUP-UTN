const TRANSICIONES_ESTADO: Record<string, readonly string[]> = {
  PENDIENTE: ["APROBADO", "CANCELADO", "COMPLETADO"],
  APROBADO: ["CANCELADO", "COMPLETADO"],
  CANCELADO: [],
  COMPLETADO: [],
};

export const permiteTransicionEstado = (actual: string, destino: string): boolean =>
  (TRANSICIONES_ESTADO[actual.trim().toUpperCase()] ?? []).includes(destino.trim().toUpperCase());
