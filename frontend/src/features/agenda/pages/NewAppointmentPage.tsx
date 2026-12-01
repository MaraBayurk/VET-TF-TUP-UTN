
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";

import {
  getAppointmentPets,
  getAppointmentVeterinarians,
  type AppointmentPet,
  type AppointmentVeterinarian,
} from "../services/appointmentOptionsService";

import {
  getAvailableSlots,
  requestAppointment,
} from "../services/appointmentService";

import "../styles/NewAppointmentPage.scss";

export default function NewAppointmentPage({ adminMode = false }: { adminMode?: boolean }) {
  const navigate = useNavigate();
  const returnPath = adminMode ? "/admin/turnos" : "/turnos";

  const [mascotas, setMascotas] = useState<AppointmentPet[]>([]);
  const [veterinarios, setVeterinarios] = useState<AppointmentVeterinarian[]>([]);
  const [mascotaId, setMascotaId] = useState("");

  const [veterinarioId, setVeterinarioId] = useState("");
  const [fecha, setFecha] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [horario, setHorario] = useState("");
  const [horarios, setHorarios] = useState<string[]>([]);

  const [motivo, setMotivo] = useState("");
  const [observaciones, setObservaciones] = useState("");

  const [loadingMascotas, setLoadingMascotas] = useState(true);
  const [loadingVeterinarios, setLoadingVeterinarios] = useState(true);
  const [loadingHorarios, setLoadingHorarios] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const [errorMascotas, setErrorMascotas] = useState("");
  const [errorVeterinarios, setErrorVeterinarios] = useState("");
  const [errorHorarios, setErrorHorarios] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [solicitudExitosa, setSolicitudExitosa] = useState(false);
  const todayLocal = (() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  })();
  const calendarDays = useMemo(() => {
    const firstWeekday = (calendarMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
    return [...Array<number | null>(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
  }, [calendarMonth]);
  const monthLabel = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric" }).format(calendarMonth);
  const selectedDateLabel = fecha
    ? new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${fecha}T12:00:00`))
    : "Elegí una fecha en el calendario";

  const selectDate = (day: number) => {
    const year = calendarMonth.getFullYear();
    const month = String(calendarMonth.getMonth() + 1).padStart(2, "0");
    const dayText = String(day).padStart(2, "0");
    setFecha(`${year}-${month}-${dayText}`);
    setHorario("");
    setHorarios([]);
    setErrorHorarios("");
  };

  useEffect(() => {
    const cargarMascotas = async () => {
      try {
        setLoadingMascotas(true);
        setErrorMascotas("");

        const resultado = await getAppointmentPets();
        setMascotas(resultado);
      } catch (error) {
        setErrorMascotas(
          error instanceof Error
            ? error.message
            : "No se pudieron cargar las mascotas.",
        );
      } finally {
        setLoadingMascotas(false);
      }
    };

    void cargarMascotas();
  }, []);

  useEffect(() => {
    let active = true;
    getAppointmentVeterinarians()
      .then((data) => { if (active) setVeterinarios(data); })
      .catch((error) => { if (active) setErrorVeterinarios(error instanceof Error ? error.message : "No se pudieron cargar los veterinarios."); })
      .finally(() => { if (active) setLoadingVeterinarios(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const id = Number(veterinarioId);

    if (!id || !fecha) {
      return;
    }

    let cancelado = false;

    const consultarHorarios = async () => {
      try {
        setLoadingHorarios(true);
        setErrorHorarios("");

        const resultado = await getAvailableSlots(id, fecha);

        if (!cancelado) {
          setHorarios(resultado.horarios_disponibles);
        }
      } catch (error) {
        if (!cancelado) {
          setHorarios([]);
          setErrorHorarios(
            error instanceof Error
              ? error.message
              : "No se pudieron consultar los horarios.",
          );
        }
      } finally {
        if (!cancelado) {
          setLoadingHorarios(false);
        }
      }
    };

    void consultarHorarios();

    return () => {
      cancelado = true;
    };
  }, [veterinarioId, fecha]);

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (
      !mascotaId ||
      !veterinarioId ||
      !fecha ||
      !horario ||
      !motivo.trim()
    ) {
      setMensaje("Completá todos los campos obligatorios.");
      return;
    }

    try {
      setEnviando(true);
      setMensaje("");

      const fechaHora = `${fecha}T${horario.length === 5 ? `${horario}:00` : horario}-03:00`;

      const resultado = await requestAppointment({
        id_mascota: Number(mascotaId),
        id_veterinario: Number(veterinarioId),
        fecha_hora: fechaHora,
        motivo: motivo.trim(),
        observaciones: observaciones.trim() || null,
      });

      setSolicitudExitosa(true);
      setMensaje(
        `¡Turno solicitado correctamente! Número de solicitud: ${resultado.id_turno}.`,
      );
    } catch (error) {
      setMensaje(
        error instanceof Error
          ? error.message
          : "No se pudo registrar la solicitud del turno.",
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="new-appointment">
      <header className="new-appointment__header">
        <button
          type="button"
          className="new-appointment__back"
          onClick={() => navigate(returnPath)}
        >
          ← {adminMode ? "Volver a gestión de turnos" : "Volver a mis turnos"}
        </button>

        <span className="new-appointment__eyebrow">
          GESTIÓN VETERINARIA
        </span>

        <h1>{adminMode ? "Crear turno" : "Solicitar un turno"}</h1>

        <p>
          {adminMode ? "Cargá una reserva para una mascota y su responsable." : "Completá los datos para gestionar una atención para tu mascota."}
        </p>
      </header>

      <section className="new-appointment__card">
        <div className="new-appointment__section-title">
          <span className="new-appointment__number">01</span>

          <div>
            <h2>Datos de la consulta</h2>
          <p>{adminMode ? "Seleccioná la mascota, el profesional y los datos de la consulta." : "Seleccioná tu mascota y el profesional."}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="new-appointment__field">
            <label htmlFor="mascota">Mascota</label>

            <select
              id="mascota"
              value={mascotaId}
              onChange={(event) => setMascotaId(event.target.value)}
              disabled={loadingMascotas || mascotas.length === 0}
              required
            >
              <option value="">
                {loadingMascotas
                  ? "Cargando mascotas..."
                  : mascotas.length === 0
                    ? "No hay mascotas disponibles"
                    : "Seleccioná una mascota"}
              </option>

              {mascotas.map((mascota) => (
                <option
                  key={mascota.id_mascota}
                  value={mascota.id_mascota}
                >
                {mascota.nombre} — {mascota.especie}{adminMode && mascota.cliente_nombre ? ` · ${mascota.cliente_nombre} ${mascota.cliente_apellido ?? ""}` : ""}
                </option>
              ))}
            </select>

            {errorMascotas && (
              <div className="new-appointment__error">
                <p>{errorMascotas}</p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                >
                  Reintentar
                </button>
              </div>
            )}
          </div>

          <div className="new-appointment__field">
            <label htmlFor="veterinario">Veterinario</label>

            <select
              id="veterinario"
              value={veterinarioId}
              onChange={(event) => { setVeterinarioId(event.target.value); setHorario(""); setHorarios([]); setErrorHorarios(""); setLoadingHorarios(false); }}
              disabled={loadingVeterinarios || veterinarios.length === 0}
              required
            >
              <option value="">
                {loadingVeterinarios ? "Cargando veterinarios..." : veterinarios.length ? "Seleccioná un veterinario" : "No hay veterinarios activos"}
              </option>
              {veterinarios.map((veterinario) => (
                <option key={veterinario.id_veterinario} value={veterinario.id_veterinario}>
                  {veterinario.nombre} {veterinario.apellido}{veterinario.especialidad ? ` — ${veterinario.especialidad}` : ""}
                </option>
              ))}
            </select>
            {errorVeterinarios && <small className="new-appointment__error-text">{errorVeterinarios}</small>}
          </div>

          <div className="new-appointment__section-title new-appointment__section-title--second">
            <span className="new-appointment__number">02</span>

            <div>
              <h2>Fecha y horario</h2>
              <p>Consultá la disponibilidad para tu atención.</p>
            </div>
          </div>

          <div className="new-appointment__availability">
            <section className="new-appointment__calendar" aria-label="Seleccionar fecha">
              <div className="new-appointment__calendar-heading">
                <h3>{monthLabel}</h3>
                <div>
                  <button type="button" aria-label="Mes anterior" disabled={calendarMonth.getFullYear() === Number(todayLocal.slice(0, 4)) && calendarMonth.getMonth() === Number(todayLocal.slice(5, 7)) - 1} onClick={() => setCalendarMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}><ChevronLeft size={18} /></button>
                  <button type="button" aria-label="Mes siguiente" onClick={() => setCalendarMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}><ChevronRight size={18} /></button>
                </div>
              </div>
              <div className="new-appointment__calendar-grid" role="grid" aria-label={monthLabel}>
                {["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map((day) => <span key={day} className="new-appointment__weekday" role="columnheader">{day}</span>)}
                {calendarDays.map((day, index) => {
                  if (day === null) return <span className="new-appointment__calendar-blank" key={`blank-${index}`} aria-hidden="true" />;
                  const dateKey = `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                  const isPast = dateKey < todayLocal;
                  const isSelected = dateKey === fecha;
                  return <button key={dateKey} type="button" role="gridcell" aria-pressed={isSelected} aria-label={`${day} de ${monthLabel}`} disabled={isPast} className={`new-appointment__calendar-day ${isSelected ? "is-selected" : ""}`} onClick={() => selectDate(day)}>{day}</button>;
                })}
              </div>
              <p className="new-appointment__calendar-hint">Seleccioná una fecha para consultar los horarios del profesional.</p>
            </section>

            <section className="new-appointment__slot-panel" aria-label="Horarios disponibles">
              <div className="new-appointment__selected-date">
                <CalendarDays size={19} />
                <div><small>Fecha seleccionada</small><strong>{selectedDateLabel}</strong></div>
              </div>
              <div className="new-appointment__slots-heading"><h3>Horarios disponibles</h3>{fecha && <span>{horarios.length} {horarios.length === 1 ? "opción" : "opciones"}</span>}</div>

              {!veterinarioId ? <p className="new-appointment__availability-message">Elegí un veterinario para consultar su agenda.</p> : !fecha ? <p className="new-appointment__availability-message">Seleccioná una fecha en el calendario.</p> : loadingHorarios ? <p className="new-appointment__availability-message" role="status">Consultando disponibilidad…</p> : errorHorarios ? <p className="new-appointment__availability-message new-appointment__availability-message--error" role="alert">{errorHorarios}</p> : horarios.length === 0 ? <p className="new-appointment__availability-message">No hay horarios disponibles para esta fecha. Probá con otro día.</p> : (
                <div className="new-appointment__slots" role="group" aria-label="Elegir horario">
                  {horarios.map((hora) => <button key={hora} type="button" aria-pressed={horario === hora} className={`new-appointment__slot ${horario === hora ? "is-selected" : ""}`} onClick={() => setHorario(hora)}><Clock3 size={15} />{hora}</button>)}
                </div>
              )}
            </section>
          </div>

          <div className="new-appointment__field">
            <label htmlFor="motivo">Motivo de la consulta</label>

            <input
              id="motivo"
              type="text"
              placeholder="Ej. Control general, vacunación..."
              value={motivo}
              onChange={(event) => setMotivo(event.target.value)}
              maxLength={150}
              required
            />
          </div>

          <div className="new-appointment__field">
            <label htmlFor="observaciones">
              Observaciones <span>(opcional)</span>
            </label>

            <textarea
              id="observaciones"
              placeholder="Agregá información importante..."
              value={observaciones}
              onChange={(event) => setObservaciones(event.target.value)}
              rows={4}
              maxLength={500}
            />
          </div>

          {mensaje && (
            <div className="new-appointment__notice">
              <span>{solicitudExitosa ? "✓" : "ℹ"}</span>
              <p>{mensaje}</p>
            </div>
          )}

          <div className="new-appointment__actions">
            {solicitudExitosa ? (
              <button
                type="button"
                className="new-appointment__submit"
                onClick={() => navigate(returnPath)}
              >
                Volver a mis turnos
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="new-appointment__cancel"
                  onClick={() => navigate(returnPath)}
                  disabled={enviando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="new-appointment__submit"
                  disabled={
                  enviando || loadingVeterinarios ||
                    loadingMascotas ||
                    loadingHorarios ||
                    !mascotaId ||
                    !veterinarioId ||
                    !fecha ||
                    !horario ||
                    !motivo.trim()
                  }
                >
                  {enviando
                    ? "Enviando solicitud..."
                    : "Confirmar solicitud"}
                </button>
              </>
            )}
          </div>
        </form>
      </section>
    </main>
  );
}

