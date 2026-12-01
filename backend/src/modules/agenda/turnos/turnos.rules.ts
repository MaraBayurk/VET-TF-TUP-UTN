const TRANSICIONES_ESTADO: Record<string, readonly string[]> = {
  PENDIENTE: ["APROBADO", "CANCELADO"],
  APROBADO: ["CANCELADO", "COMPLETADO"],
  CANCELADO: [],
  COMPLETADO: [],
};

export interface FranjaDisponibilidad {
  hora_inicio: string;
  hora_fin: string;
  intervalo_minutos: number;
}

export interface ReservaOcupada {
  hora_inicio: string;
  intervalo_minutos: number;
}

const horaAMinutos = (hora: string): number => {
  const [horas, minutos, segundos = 0] = hora.split(":").map(Number);
  return horas * 60 + minutos + segundos / 60;
};

export const esBloqueValido = (
  hora: string,
  franjas: readonly FranjaDisponibilidad[],
): boolean => {
  const minutosSolicitados = horaAMinutos(hora);

  return franjas.some((franja) => {
    const inicio = horaAMinutos(franja.hora_inicio);
    const fin = horaAMinutos(franja.hora_fin);
    const intervalo = Number(franja.intervalo_minutos);
    const diferencia = minutosSolicitados - inicio;

    return (
      intervalo > 0 &&
      diferencia >= 0 &&
      diferencia % intervalo === 0 &&
      minutosSolicitados + intervalo <= fin
    );
  });
};

export const calcularHorariosDisponibles = (
  franjas: readonly FranjaDisponibilidad[],
  reservas: readonly ReservaOcupada[],
  opciones: { esHoy: boolean; horaActual: string },
): string[] => {
  const ocupados = reservas.map((reserva) => {
    const inicio = horaAMinutos(reserva.hora_inicio);
    return { inicio, fin: inicio + Number(reserva.intervalo_minutos) };
  });
  const disponibles: string[] = [];
  const minutoActual = horaAMinutos(opciones.horaActual);

  for (const franja of franjas) {
    const inicio = horaAMinutos(franja.hora_inicio);
    const fin = horaAMinutos(franja.hora_fin);
    const intervalo = Number(franja.intervalo_minutos);
    if (intervalo <= 0) continue;

    for (let minuto = inicio; minuto + intervalo <= fin; minuto += intervalo) {
      if (opciones.esHoy && minuto <= minutoActual) continue;

      const estaOcupado = ocupados.some(
        (reserva) => minuto < reserva.fin && minuto + intervalo > reserva.inicio,
      );
      if (estaOcupado) continue;

      const hora = Math.floor(minuto / 60);
      const minutos = minuto % 60;
      disponibles.push(
        `${String(hora).padStart(2, "0")}:${String(minutos).padStart(2, "0")}:00`,
      );
    }
  }

  return disponibles;
};

export const permiteTransicionEstado = (actual: string, destino: string): boolean =>
  (TRANSICIONES_ESTADO[actual.trim().toUpperCase()] ?? []).includes(destino.trim().toUpperCase());
