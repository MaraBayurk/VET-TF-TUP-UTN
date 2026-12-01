import { useMemo, useState } from "react";
import { CalendarDays, RefreshCw } from "lucide-react";
import useAppointments from "../hooks/useAppointments";
import "../styles/VeterinarianAgendaPage.scss";

export default function VeterinarianAgendaPage() {
  const { appointments, loading, error, refresh } = useAppointments("veterinario");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("todos");
  const statuses = useMemo(() => [...new Set(appointments.map((item) => item.estado))], [appointments]);
  const filtered = appointments.filter((item) => (!date || item.fecha_hora.slice(0, 10) === date) && (status === "todos" || item.estado === status));
  return (
    <section className="vet-agenda">
      <header className="vet-agenda__header">
        <div>
          <span className="vet-agenda__eyebrow">AGENDA CLÍNICA</span>
          <h1>Mis turnos</h1>
          <p>Consulta los pacientes asignados a tu agenda.</p>
        </div>
        <button
          className="vet-agenda__refresh"
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
        >
          <RefreshCw size={17} /> Actualizar
        </button>
      </header>

      <div className="vet-agenda__filters">
        <label>
          Fecha
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
        <label>
          Estado
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="todos">Todos</option>
            {statuses.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
      </div>

      {error && <p className="vet-agenda__message vet-agenda__message--error" role="alert">{error}</p>}
      {loading ? (
        <p className="vet-agenda__message" role="status">Cargando agenda…</p>
      ) : filtered.length === 0 ? (
        <p className="vet-agenda__message">No hay turnos para los filtros seleccionados.</p>
      ) : (
        <div className="vet-agenda__table-wrap">
          <table>
            <thead>
              <tr><th>Fecha y hora</th><th>Mascota</th><th>Responsable</th><th>Motivo</th><th>Estado</th></tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const normalizedStatus = item.estado.toLocaleUpperCase("es-AR");
                const statusClass = normalizedStatus === "PENDIENTE"
                  ? "vet-agenda__status--pending"
                  : normalizedStatus === "CANCELADO"
                    ? "vet-agenda__status--cancelled"
                    : ["COMPLETADO", "FINALIZADO"].includes(normalizedStatus)
                      ? "vet-agenda__status--completed"
                      : "";

                return (
                  <tr key={item.id_turno}>
                    <td>
                      <span className="vet-agenda__date">
                        <CalendarDays size={15} />
                        {new Date(item.fecha_hora).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}
                      </span>
                    </td>
                    <td>{item.nombre_mascota}</td>
                    <td>{item.nombre_cliente} {item.apellido_cliente}</td>
                    <td>{item.motivo || "—"}</td>
                    <td><span className={`vet-agenda__status ${statusClass}`}>{item.estado}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
