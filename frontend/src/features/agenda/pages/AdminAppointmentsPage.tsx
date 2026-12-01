
import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, RefreshCw, Search, PawPrint, UserRound, Clock, ClipboardList, Check, X, CalendarPlus } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { getAllAppointments, getAppointmentStates, updateAppointmentStatus } from "../services/appointmentService";
import type { Appointment } from "../types/appointment.types";

import "../styles/AdminAppointmentsPage.scss";

const formatDate = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Fecha no disponible";
  }

  return date.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const formatTime = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "--:--";
  }

  return date.toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const normalize = (value?: string | null) =>
  (value ?? "").trim().toLocaleLowerCase("es");

const getStatusClass = (status: string) => {
  const normalized = normalize(status);

  if (normalized.includes("pendiente")) return "pending";
  if (normalized.includes("aprobado")) return "confirmed";
  if (normalized.includes("cancelado")) return "cancelled";
  if (normalized.includes("completado")) {
    return "completed";
  }

  return "default";
};

export default function AdminAppointmentsPage() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [dateFilter, setDateFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [appointmentStates, setAppointmentStates] = useState<{ id_estado_turno: number; nombre: string }[]>([]);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [data, states] = await Promise.all([getAllAppointments(), getAppointmentStates()]);
      setAppointments(data);
      setAppointmentStates(states);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los turnos.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const changeStatus = async (idTurno: number, statusName: "APROBADO" | "CANCELADO") => {
    if (statusName === "CANCELADO" && !window.confirm(`¿Cancelar el turno #${idTurno}?`)) return;
    const state = appointmentStates.find((item) => item.nombre.trim().toUpperCase() === statusName);
    if (!state) { setActionError(`El catálogo no contiene el estado ${statusName}.`); return; }
    setUpdatingId(idTurno);
    setActionError("");
    setActionMessage("");
    try {
      await updateAppointmentStatus(idTurno, { id_estado_turno: state.id_estado_turno });
      await loadAppointments();
      setActionMessage(`Turno #${idTurno} actualizado a ${statusName}.`);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "No se pudo actualizar el turno.");
    } finally { setUpdatingId(null); }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadAppointments(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAppointments]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      const searchText = normalize(search);

      const clientName = [
        appointment.nombre_cliente,
        appointment.apellido_cliente,
      ]
        .filter(Boolean)
        .join(" ");

      const veterinarianName = [
        appointment.nombre_veterinario,
        appointment.apellido_veterinario,
      ]
        .filter(Boolean)
        .join(" ");

      const searchableText = [
        String(appointment.id_turno),
        appointment.nombre_mascota,
        clientName,
        veterinarianName,
        appointment.motivo,
        appointment.estado,
      ]
        .map(normalize)
        .join(" ");

      const matchesSearch =
        !searchText || searchableText.includes(searchText);

      const matchesStatus =
        statusFilter === "todos" ||
        normalize(appointment.estado) === normalize(statusFilter);

      const appointmentDate = appointment.fecha_hora.slice(0, 10);
      const matchesDate =
        !dateFilter || appointmentDate === dateFilter;

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [appointments, search, statusFilter, dateFilter]);

  const statusOptions = useMemo(() => {
    return Array.from(
      new Set(
        appointments
          .map((appointment) => appointment.estado)
          .filter(Boolean),
      ),
    );
  }, [appointments]);

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("todos");
    setDateFilter("");
  };

  const pendingCount = appointments.filter(
    (appointment) => getStatusClass(appointment.estado) === "pending",
  ).length;

  const confirmedCount = appointments.filter(
    (appointment) => getStatusClass(appointment.estado) === "confirmed",
  ).length;

  const cancelledCount = appointments.filter(
    (appointment) => getStatusClass(appointment.estado) === "cancelled",
  ).length;

  return (
    <main className="admin-appointments">
      <header className="admin-appointments__header">
        <div>
          <span className="admin-appointments__eyebrow">
            GESTIÓN VETERINARIA
          </span>

          <h1>Gestión de turnos</h1>

          <p>
            Consultá y supervisá los turnos registrados en el sistema.
          </p>
        </div>

        <div className="admin-appointments__header-actions">
          <button type="button" className="admin-appointments__create" onClick={() => navigate("/admin/turnos/nuevo")}>
            <CalendarPlus size={17} /> Crear turno
          </button>
          <button type="button" className="admin-appointments__refresh" onClick={() => void loadAppointments()} disabled={loading}>
            <RefreshCw size={17} className={loading ? "is-spinning" : ""} /> Actualizar
          </button>
        </div>
      </header>

      <section className="admin-appointments__stats">
        <article className="appointment-stat">
          <div className="appointment-stat__icon total">
            <CalendarDays size={21} />
          </div>
          <div>
            <span>Total de turnos</span>
            <strong>{appointments.length}</strong>
          </div>
        </article>

        <article className="appointment-stat">
          <div className="appointment-stat__icon pending">
            <Clock size={21} />
          </div>
          <div>
            <span>Pendientes</span>
            <strong>{pendingCount}</strong>
          </div>
        </article>

        <article className="appointment-stat">
          <div className="appointment-stat__icon confirmed">
            <ClipboardList size={21} />
          </div>
          <div>
            <span>Confirmados</span>
            <strong>{confirmedCount}</strong>
          </div>
        </article>

        <article className="appointment-stat">
          <div className="appointment-stat__icon cancelled">
            <CalendarDays size={21} />
          </div>
          <div>
            <span>Cancelados</span>
            <strong>{cancelledCount}</strong>
          </div>
        </article>
      </section>

      <section className="admin-appointments__content">
        <div className="admin-appointments__section-header">
          <div>
            <h2>Listado de turnos</h2>
            <p>
              {filteredAppointments.length} resultado(s) encontrados
            </p>
          </div>
        </div>

        <div className="admin-appointments__filters">
          <div className="appointment-search">
            <Search size={18} />
            <input
              type="search"
              placeholder="Buscar por mascota, cliente o veterinario..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            aria-label="Filtrar por estado"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="todos">Todos los estados</option>
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="Filtrar por fecha"
            value={dateFilter}
            onChange={(event) => setDateFilter(event.target.value)}
          />

          <button
            type="button"
            className="admin-appointments__clear"
            onClick={clearFilters}
          >
            Limpiar
          </button>
        </div>

        {error && (
          <div className="admin-appointments__error" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => void loadAppointments()}>
              Reintentar
            </button>
          </div>
        )}
        {actionError && <div className="admin-appointments__error" role="alert">{actionError}</div>}
        {actionMessage && <div className="admin-appointments__success" role="status">{actionMessage}</div>}

        {loading ? (
          <div className="admin-appointments__message">
            <RefreshCw size={24} className="is-spinning" />
            <p>Cargando turnos...</p>
          </div>
        ) : !error && filteredAppointments.length === 0 ? (
          <div className="admin-appointments__empty">
            <CalendarDays size={36} />
            <h3>No se encontraron turnos</h3>
            <p>
              No hay turnos que coincidan con los filtros seleccionados.
            </p>
          </div>
        ) : !error ? (
          <div className="admin-appointments__table-wrapper">
            <table className="admin-appointments__table">
              <thead>
                <tr>
                  <th>N.º</th>
                  <th>Fecha y hora</th>
                  <th>Mascota</th>
                  <th>Cliente</th>
                  <th>Veterinario</th>
                  <th>Motivo</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {filteredAppointments.map((appointment) => {
                  const clientName = [
                    appointment.nombre_cliente,
                    appointment.apellido_cliente,
                  ]
                    .filter(Boolean)
                    .join(" ");

                  const veterinarianName = [
                    appointment.nombre_veterinario,
                    appointment.apellido_veterinario,
                  ]
                    .filter(Boolean)
                    .join(" ");

                  return (
                    <tr key={appointment.id_turno}>
                      <td className="appointment-number">
                        #{appointment.id_turno}
                      </td>

                      <td>
                        <div className="appointment-date">
                          <strong>{formatDate(appointment.fecha_hora)}</strong>
                          <span>{formatTime(appointment.fecha_hora)} hs</span>
                        </div>
                      </td>
                      <td>
                        <div className="appointment-person">
                          <PawPrint size={17} />
                          <strong>{appointment.nombre_mascota}</strong>
                        </div>
                      </td>

                      <td>
                        <div className="appointment-person">
                          <UserRound size={17} />
                          <span>{clientName || "No disponible"}</span>
                        </div>
                      </td>

                      <td>
                        {veterinarianName || "No asignado"}
                      </td>

                      <td className="appointment-reason">
                        {appointment.motivo || "Sin especificar"}
                      </td>

                      <td>
                        <span
                          className={`appointment-status appointment-status--${getStatusClass(
                            appointment.estado,
                          )}`}
                        >
                          {appointment.estado}
                        </span>
                      </td>
                      <td className="appointment-actions">
                        {normalize(appointment.estado) === "pendiente" && <button className="appointment-actions__approve" type="button" disabled={updatingId === appointment.id_turno} onClick={() => void changeStatus(appointment.id_turno, "APROBADO")} aria-label={`Aprobar turno ${appointment.id_turno}`}><Check size={15} /><span>Aprobar</span></button>}
                        {["pendiente", "aprobado"].includes(normalize(appointment.estado)) && <button className="appointment-actions__cancel" type="button" disabled={updatingId === appointment.id_turno} onClick={() => void changeStatus(appointment.id_turno, "CANCELADO")} aria-label={`Cancelar turno ${appointment.id_turno}`}><X size={15} /><span>Cancelar</span></button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </main>
  );
}

