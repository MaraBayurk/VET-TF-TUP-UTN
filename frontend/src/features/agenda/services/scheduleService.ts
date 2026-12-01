import axios from "axios";
import axiosInstance from "../../../core/api/axiosInstance";
import {
  getAppointmentVeterinarians,
  type AppointmentVeterinarian,
} from "./appointmentOptionsService";
import type {
  Schedule,
  SchedulePayload,
  ScheduleFilters,
  ScheduleApiResponse,
  VeterinarianOption,
} from "../types/schedule.types";

export type { Schedule, SchedulePayload } from "../types/schedule.types";

export interface ScheduleException {
  fecha: string;
  cerrado: boolean | number;
  intervalo_minutos: number;
  franjas: { hora_inicio: string; hora_fin: string }[];
}

export interface ScheduleExceptionPayload {
  id_veterinario: number;
  fecha: string;
  cerrado: boolean;
  intervalo_minutos: number;
  franjas: { hora_inicio: string; hora_fin: string }[];
}

const unwrap = <T,>(response: ScheduleApiResponse<T>): T => {
  if (response.status !== "success" || response.data === undefined) {
    throw new Error(response.message || "La respuesta del servidor no es válida.");
  }
  return response.data;
};

const errorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<ScheduleApiResponse<unknown>>(error)) {
    return error.response?.data?.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
};

const throwServiceError = (error: unknown, fallback: string): never => {
  throw new Error(errorMessage(error, fallback), { cause: error });
};

export const getScheduleVeterinarians = (): Promise<AppointmentVeterinarian[]> =>
  getAppointmentVeterinarians();

export async function getSchedules(filters: ScheduleFilters = {}): Promise<Schedule[]> {
  try {
    const { data } = await axiosInstance.get<ScheduleApiResponse<Schedule[]>>(
      "/horarios",
      { params: filters },
    );
    return unwrap(data);
  } catch (error) {
    return throwServiceError(error, "No se pudieron consultar los horarios de atención.");
  }
}

export async function createSchedule(payload: SchedulePayload): Promise<void> {
  try {
    await axiosInstance.post("/horarios", payload);
  } catch (error) {
    return throwServiceError(error, "No se pudo registrar el horario de atención.");
  }
}

export async function updateSchedule(
  idHorario: number,
  payload: SchedulePayload,
): Promise<void> {
  try {
    await axiosInstance.put(`/horarios/${idHorario}`, payload);
  } catch (error) {
    return throwServiceError(error, "No se pudo modificar el horario de atención.");
  }
}

export async function deactivateSchedule(idHorario: number): Promise<void> {
  try {
    await axiosInstance.delete(`/horarios/${idHorario}`);
  } catch (error) {
    return throwServiceError(error, "No se pudo dar de baja el horario de atención.");
  }
}

export async function getVeterinarians(): Promise<VeterinarianOption[]> {
  try {
    const { data } = await axiosInstance.get<ScheduleApiResponse<VeterinarianOption[]>>(
      "/usuarios",
    );
    return unwrap(data).filter(
      (veterinarian) => Number.isInteger(Number(veterinarian.id_veterinario))
        && Number(veterinarian.id_veterinario) > 0,
    );
  } catch (error) {
    return throwServiceError(error, "No se pudieron consultar los veterinarios.");
  }
}

export async function getScheduleException(
  idVeterinario: number,
  fecha: string,
): Promise<ScheduleException | null> {
  try {
    const { data } = await axiosInstance.get<ScheduleApiResponse<ScheduleException | null>>(
      "/horarios/excepciones",
      { params: { id_veterinario: idVeterinario, fecha } },
    );
    if (data.status !== "success") {
      throw new Error(data.message || "No se pudo consultar la disponibilidad puntual.");
    }
    return data.data ?? null;
  } catch (error) {
    return throwServiceError(error, "No se pudo consultar la disponibilidad puntual.");
  }
}

export async function saveScheduleException(payload: ScheduleExceptionPayload): Promise<void> {
  try {
    await axiosInstance.put("/horarios/excepciones", payload);
  } catch (error) {
    return throwServiceError(error, "No se pudo guardar la disponibilidad puntual.");
  }
}

export async function removeScheduleException(
  idVeterinario: number,
  fecha: string,
): Promise<void> {
  try {
    await axiosInstance.delete("/horarios/excepciones", {
      params: { id_veterinario: idVeterinario, fecha },
    });
  } catch (error) {
    return throwServiceError(error, "No se pudo restaurar el horario semanal.");
  }
}
