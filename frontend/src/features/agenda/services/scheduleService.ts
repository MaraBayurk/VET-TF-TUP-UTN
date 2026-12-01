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
