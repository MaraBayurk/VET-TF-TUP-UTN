import axios from "axios";
import axiosInstance from "../../../core/api/axiosInstance";
import { getAppointmentVeterinarians, type AppointmentVeterinarian } from "./appointmentOptionsService";

export interface Schedule {
  id_horario: number;
  id_veterinario: number;
  veterinario_nombre: string;
  veterinario_apellido: string;
  especialidad: string | null;
  dia_semana: number;
  hora_inicio: string;
  hora_fin: string;
  intervalo_minutos: number;
  activo: number | boolean;
}

export interface SchedulePayload {
  id_veterinario: number;
  dia_semana: number;
  hora_inicio: string;
  hora_fin: string;
  intervalo_minutos: number;
}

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

interface ApiEnvelope<T> { status: "success" | "error"; message?: string; data?: T }

const errorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<ApiEnvelope<unknown>>(error)) return error.response?.data?.message || fallback;
  return error instanceof Error ? error.message : fallback;
};

export const getScheduleVeterinarians = (): Promise<AppointmentVeterinarian[]> => getAppointmentVeterinarians();

export async function getSchedules(): Promise<Schedule[]> {
  try {
    const { data } = await axiosInstance.get<ApiEnvelope<Schedule[]>>("/horarios");
    if (data.status !== "success" || !data.data) throw new Error(data.message || "La respuesta de horarios no es válida.");
    return data.data;
  } catch (error) {
    throw new Error(errorMessage(error, "No se pudieron cargar los horarios."), { cause: error });
  }
}

export async function createSchedule(payload: SchedulePayload): Promise<void> {
  try { await axiosInstance.post("/horarios", payload); }
  catch (error) { throw new Error(errorMessage(error, "No se pudo guardar el horario."), { cause: error }); }
}

export async function updateSchedule(id: number, payload: SchedulePayload): Promise<void> {
  try { await axiosInstance.put(`/horarios/${id}`, payload); }
  catch (error) { throw new Error(errorMessage(error, "No se pudo actualizar el horario."), { cause: error }); }
}

export async function deactivateSchedule(id: number): Promise<void> {
  try { await axiosInstance.delete(`/horarios/${id}`); }
  catch (error) { throw new Error(errorMessage(error, "No se pudo dar de baja el horario."), { cause: error }); }
}

export async function getScheduleException(idVeterinario: number, fecha: string): Promise<ScheduleException | null> {
  try {
    const { data } = await axiosInstance.get<ApiEnvelope<ScheduleException | null>>("/horarios/excepciones", { params: { id_veterinario: idVeterinario, fecha } });
    if (data.status !== "success") throw new Error(data.message || "No se pudo consultar la disponibilidad puntual.");
    return data.data ?? null;
  } catch (error) {
    throw new Error(errorMessage(error, "No se pudo consultar la disponibilidad puntual."), { cause: error });
  }
}

export async function saveScheduleException(payload: ScheduleExceptionPayload): Promise<void> {
  try {
    await axiosInstance.put("/horarios/excepciones", payload);
  } catch (error) {
    throw new Error(errorMessage(error, "No se pudo guardar la disponibilidad puntual."), { cause: error });
  }
}

export async function removeScheduleException(idVeterinario: number, fecha: string): Promise<void> {
  try {
    await axiosInstance.delete("/horarios/excepciones", { params: { id_veterinario: idVeterinario, fecha } });
  } catch (error) {
    throw new Error(errorMessage(error, "No se pudo restaurar el horario semanal."), { cause: error });
  }
}
