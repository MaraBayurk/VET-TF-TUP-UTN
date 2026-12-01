import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  Clock3,
  Info,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  createSchedule,
  deactivateSchedule,
  getScheduleVeterinarians,
  getSchedules,
  getScheduleException,
  saveScheduleException,
  removeScheduleException,
  updateSchedule,
  type Schedule,
  type SchedulePayload,
} from "../services/scheduleService";
import type { AppointmentVeterinarian } from "../services/appointmentOptionsService";
import "../styles/SchedulesPage.scss";

const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const DEFAULT_INTERVAL = 30;
const getToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

interface TimeRange {
  id?: number;
  start: string;
  end: string;
}

interface DayDraft {
  enabled: boolean;
  ranges: TimeRange[];
}

type WeekDraft = DayDraft[];

const createEmptyWeek = (): WeekDraft => DAYS.map(() => ({ enabled: false, ranges: [] }));

const createWeekDraft = (rows: Schedule[]): WeekDraft => {
  const draft = createEmptyWeek();
  rows.forEach((row) => {
    const day = draft[row.dia_semana - 1];
    if (!day) return;
    day.enabled = true;
    day.ranges.push({
      id: row.id_horario,
      start: row.hora_inicio.slice(0, 5),
      end: row.hora_fin.slice(0, 5),
    });
  });
  return draft;
};

function SchedulesPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [veterinarians, setVeterinarians] = useState<AppointmentVeterinarian[]>([]);
  const [selectedVeterinarianId, setSelectedVeterinarianId] = useState("");
  const [week, setWeek] = useState<WeekDraft>(createEmptyWeek);
  const [intervalMinutes, setIntervalMinutes] = useState(DEFAULT_INTERVAL);
  const [scope, setScope] = useState<"weekly" | "date">("weekly");
  const [exceptionDate, setExceptionDate] = useState(getToday);
  const [weekBeforeEdit, setWeekBeforeEdit] = useState<WeekDraft | null>(null);
  const [hasException, setHasException] = useState(false);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const selectedVeterinarian = useMemo(
    () => veterinarians.find((vet) => String(vet.id_veterinario) === selectedVeterinarianId) ?? null,
    [veterinarians, selectedVeterinarianId],
  );

  const loadDateException = async (veterinarianId: number, date: string, rows = schedules) => {
    const dateObject = new Date(`${date}T12:00:00`);
    const dayIndex = (dateObject.getDay() + 6) % 7;
    const exception = await getScheduleException(veterinarianId, date);
    setHasException(Boolean(exception));
    const nextWeek = createEmptyWeek();
    const inherited = rows.filter((row) => row.id_veterinario === veterinarianId && row.dia_semana === dayIndex + 1);
    const sourceRanges = exception
      ? exception.franjas.map((range) => ({ start: range.hora_inicio.slice(0, 5), end: range.hora_fin.slice(0, 5) }))
      : inherited.map((range) => ({ id: range.id_horario, start: range.hora_inicio.slice(0, 5), end: range.hora_fin.slice(0, 5) }));
    nextWeek[dayIndex] = { enabled: exception ? Number(exception.cerrado) !== 1 : sourceRanges.length > 0, ranges: sourceRanges };
    setWeek(nextWeek);
    setIntervalMinutes(exception?.intervalo_minutos ?? inherited[0]?.intervalo_minutos ?? DEFAULT_INTERVAL);
  };

  const activateDateScope = async (date: string) => {
    setExceptionDate(date);
    setScope("date");
    setEditing(false);
    setError("");
    setMessage("");
    if (!selectedVeterinarian) return;
    try {
      await loadDateException(selectedVeterinarian.id_veterinario, date);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo consultar la disponibilidad puntual.");
    }
  };

  const activateWeeklyScope = () => {
    setScope("weekly");
    setEditing(false);
    setError("");
    setMessage("");
    const rows = schedules.filter((row) => String(row.id_veterinario) === selectedVeterinarianId);
    setWeek(createWeekDraft(rows));
    setIntervalMinutes(rows[0]?.intervalo_minutos ?? DEFAULT_INTERVAL);
  };

  const restoreWeeklySchedule = async () => {
    if (!selectedVeterinarian || !hasException) return;
    if (!window.confirm("¿Eliminar esta excepción y volver a usar el horario semanal para la fecha seleccionada?")) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await removeScheduleException(selectedVeterinarian.id_veterinario, exceptionDate);
      await loadDateException(selectedVeterinarian.id_veterinario, exceptionDate);
      setMessage("Se restauró el horario semanal para esa fecha.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo restaurar el horario semanal.");
    } finally {
      setSaving(false);
    }
  };

  const loadSchedules = useCallback(async () => {
    setLoading(true);
    try {
      setError("");
      const data = await getSchedules();
      setSchedules(data);
      if (selectedVeterinarianId) {
        const rows = data.filter((row) => String(row.id_veterinario) === selectedVeterinarianId);
        setWeek(createWeekDraft(rows));
        setIntervalMinutes(rows[0]?.intervalo_minutos ?? DEFAULT_INTERVAL);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudieron cargar los horarios.");
    } finally {
      setLoading(false);
    }
  }, [selectedVeterinarianId]);

  useEffect(() => {
    let active = true;
    Promise.all([getSchedules(), getScheduleVeterinarians()])
      .then(([scheduleData, veterinarianData]) => {
        if (!active) return;
        setSchedules(scheduleData);
        setVeterinarians(veterinarianData);
        const initialVetId = veterinarianData[0] ? String(veterinarianData[0].id_veterinario) : "";
        setSelectedVeterinarianId(initialVetId);
        const initialRows = scheduleData.filter((row) => String(row.id_veterinario) === initialVetId);
        setWeek(createWeekDraft(initialRows));
        setIntervalMinutes(initialRows[0]?.intervalo_minutos ?? DEFAULT_INTERVAL);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "No se pudo cargar la configuración de agenda.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const selectVeterinarian = (veterinarian: AppointmentVeterinarian) => {
    if (editing && !window.confirm("Hay cambios sin guardar. ¿Descartarlos y cambiar de veterinario?")) return;
    const id = String(veterinarian.id_veterinario);
    const rows = schedules.filter((row) => row.id_veterinario === veterinarian.id_veterinario);
    setSelectedVeterinarianId(id);
    setWeek(createWeekDraft(rows));
    setIntervalMinutes(rows[0]?.intervalo_minutos ?? DEFAULT_INTERVAL);
    setEditing(false);
    setError("");
    setMessage("");
    if (scope === "date") void loadDateException(veterinarian.id_veterinario, exceptionDate);
  };

  const startEditing = () => {
    if (scope === "date") {
      setWeekBeforeEdit(week.map((day) => ({ ...day, ranges: day.ranges.map((range) => ({ ...range })) })));
      setEditing(true);
      setMessage("");
      setError("");
      return;
    }
    const rows = schedules.filter((row) => String(row.id_veterinario) === selectedVeterinarianId);
    setWeek(createWeekDraft(rows));
    setIntervalMinutes(rows[0]?.intervalo_minutos ?? DEFAULT_INTERVAL);
    setEditing(true);
    setMessage("");
    setError("");
  };

  const cancelEditing = () => {
    if (scope === "date" && weekBeforeEdit) {
      setWeek(weekBeforeEdit);
      setWeekBeforeEdit(null);
      setEditing(false);
      setError("");
      return;
    }
    const rows = schedules.filter((row) => String(row.id_veterinario) === selectedVeterinarianId);
    setWeek(createWeekDraft(rows));
    setIntervalMinutes(rows[0]?.intervalo_minutos ?? DEFAULT_INTERVAL);
    setEditing(false);
    setError("");
  };

  const toggleDay = (index: number) => {
    setWeek((current) => current.map((day, dayIndex) => {
      if (dayIndex !== index) return day;
      const enabled = !day.enabled;
      return {
        enabled,
        ranges: enabled && day.ranges.length === 0
          ? [{ start: "09:00", end: "13:00" }]
          : day.ranges,
      };
    }));
  };

  const addRange = (index: number) => {
    setWeek((current) => current.map((day, dayIndex) => {
      if (dayIndex !== index) return day;
      const start = day.ranges.length === 0 ? "09:00" : "15:00";
      const end = day.ranges.length === 0 ? "13:00" : "19:00";
      return { enabled: true, ranges: [...day.ranges, { start, end }] };
    }));
  };

  const removeRange = (dayIndex: number, rangeIndex: number) => {
    setWeek((current) => current.map((day, index) => {
      if (index !== dayIndex) return day;
      const ranges = day.ranges.filter((_, itemIndex) => itemIndex !== rangeIndex);
      return { enabled: ranges.length > 0, ranges };
    }));
  };

  const updateRange = (dayIndex: number, rangeIndex: number, field: "start" | "end", value: string) => {
    setWeek((current) => current.map((day, index) => index !== dayIndex ? day : {
      ...day,
      ranges: day.ranges.map((range, itemIndex) => itemIndex !== rangeIndex ? range : { ...range, [field]: value }),
    }));
  };

  const saveWeek = async () => {
    if (!selectedVeterinarian) return;
    setSaving(true);
    setError("");
    setMessage("");
    if (scope === "date") {
      const dayIndex = (new Date(`${exceptionDate}T12:00:00`).getDay() + 6) % 7;
      const day = week[dayIndex];
      try {
        await saveScheduleException({
          id_veterinario: selectedVeterinarian.id_veterinario,
          fecha: exceptionDate,
          cerrado: !day.enabled,
          intervalo_minutos: intervalMinutes,
          franjas: day.enabled ? day.ranges.map((range) => ({ hora_inicio: `${range.start}:00`, hora_fin: `${range.end}:00` })) : [],
        });
        setHasException(true);
        setMessage("La disponibilidad para esa fecha se guardó correctamente.");
        setWeekBeforeEdit(null);
        setEditing(false);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "No se pudo guardar la disponibilidad puntual.");
      } finally {
        setSaving(false);
      }
      return;
    }
    const veterinarianSchedules = schedules.filter((row) => row.id_veterinario === selectedVeterinarian.id_veterinario);
    const retainedIds = new Set(week.flatMap((day) => day.enabled ? day.ranges.flatMap((range) => range.id ? [range.id] : []) : []));
    const removed = veterinarianSchedules.filter((row) => !retainedIds.has(row.id_horario));

    const toPayload = (dayIndex: number, range: TimeRange): SchedulePayload => ({
      id_veterinario: selectedVeterinarian.id_veterinario,
      dia_semana: dayIndex + 1,
      hora_inicio: `${range.start}:00`,
      hora_fin: `${range.end}:00`,
      intervalo_minutos: intervalMinutes,
    });

    try {
      for (const row of removed) await deactivateSchedule(row.id_horario);
      for (const [dayIndex, day] of week.entries()) {
        if (!day.enabled) continue;
        for (const range of day.ranges) {
          const payload = toPayload(dayIndex, range);
          if (range.id) await updateSchedule(range.id, payload);
          else await createSchedule(payload);
        }
      }
      setMessage("La configuración semanal se guardó correctamente.");
      setEditing(false);
      await loadSchedules();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo guardar la configuración completa.");
      await loadSchedules();
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="schedules-page">
      <header className="schedules-page__banner">
        <div>
          <span>CONFIGURACIÓN</span>
          <h1>Horarios de atención</h1>
          <p>Definí los días, horarios e intervalos de atención de cada veterinario.</p>
        </div>
        <CalendarClock size={56} aria-hidden="true" />
      </header>

      {error && <div className="schedules-page__notice schedules-page__notice--error" role="alert"><span>{error}</span><button type="button" onClick={() => void loadSchedules()}>Reintentar</button></div>}
      {message && <div className="schedules-page__notice schedules-page__notice--success" role="status">{message}</div>}

      <div className="schedules-page__layout">
        <aside className="schedules-page__veterinarians">
          <div className="schedules-page__section-heading"><h2>Veterinarios</h2><span>{veterinarians.length}</span></div>
          {veterinarians.map((vet) => {
            const selected = selectedVeterinarianId === String(vet.id_veterinario);
            return <button key={vet.id_veterinario} type="button" className={`schedules-page__vet-card ${selected ? "is-selected" : ""}`} onClick={() => selectVeterinarian(vet)}>
              <span className="schedules-page__avatar">{vet.nombre.charAt(0)}{vet.apellido.charAt(0)}</span>
              <span className="schedules-page__vet-info"><strong>{vet.nombre} {vet.apellido}</strong><small>{vet.especialidad || "Veterinario"}</small></span>
              <span className="schedules-page__arrow">›</span>
            </button>;
          })}
          {!loading && veterinarians.length === 0 && <p className="schedules-page__muted">No hay veterinarios activos para configurar.</p>}
        </aside>

        <main className="schedules-page__weekly">
          {selectedVeterinarian ? <>
            <div className="schedules-page__profile">
              <div className="schedules-page__profile-person"><span className="schedules-page__avatar schedules-page__avatar--large">{selectedVeterinarian.nombre.charAt(0)}{selectedVeterinarian.apellido.charAt(0)}</span><div><h2>{selectedVeterinarian.nombre} {selectedVeterinarian.apellido}</h2><p>{selectedVeterinarian.especialidad || "Atención veterinaria"}</p></div></div>
              {!editing ? <div className="schedules-page__edit-actions">{scope === "date" && hasException && <button type="button" className="schedules-page__cancel" onClick={() => void restoreWeeklySchedule()} disabled={saving}><RotateCcw size={14} />Restaurar semana</button>}<button type="button" className="schedules-page__edit" onClick={startEditing}><Pencil size={15} />Editar</button></div> : <div className="schedules-page__edit-actions"><button type="button" className="schedules-page__cancel" onClick={cancelEditing} disabled={saving}><X size={15} />Cancelar</button><button type="button" className="schedules-page__save" onClick={() => void saveWeek()} disabled={saving}><Save size={15} />{saving ? "Guardando…" : "Guardar cambios"}</button></div>}
            </div>

            <div className="schedules-page__scope-tabs" role="group" aria-label="Alcance de horarios">
              <button type="button" className={scope === "weekly" ? "is-active" : ""} aria-pressed={scope === "weekly"} onClick={activateWeeklyScope}>Semana habitual</button>
              <button type="button" className={scope === "date" ? "is-active" : ""} aria-pressed={scope === "date"} onClick={() => void activateDateScope(exceptionDate)}>Fecha puntual</button>
            </div>
            {scope === "date" && <div className="schedules-page__exception-date">
              <label>Fecha a personalizar<input type="date" value={exceptionDate} disabled={editing} onChange={(event) => void activateDateScope(event.target.value)} /></label>
              <p>{hasException ? "Hay una excepción guardada. Reemplaza el horario semanal solo para esta fecha." : "No hay excepción guardada; se muestra el horario semanal. Al guardar, esta fecha tendrá su propia configuración."} Podés cerrar el día o definir franjas distintas.</p>
            </div>}
            <div className="schedules-page__weekly-heading"><h2>{scope === "weekly" ? "Configuración semanal recurrente" : "Disponibilidad para una fecha"}</h2><p>{scope === "weekly" ? "Se repite cada semana hasta que la edites." : new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${exceptionDate}T12:00:00`))}</p></div>
            <label className="schedules-page__interval">Intervalo de atención<select disabled={!editing} value={intervalMinutes} onChange={(event) => setIntervalMinutes(Number(event.target.value))}>{[15, 20, 30, 40, 45, 60, 90, 120].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutos</option>)}</select></label>

            <div className="schedules-page__days">
              {DAYS.map((dayName, dayIndex) => {
                const day = week[dayIndex];
                if (scope === "date" && dayIndex !== (new Date(`${exceptionDate}T12:00:00`).getDay() + 6) % 7) return null;
                return <div key={dayName} className={`schedules-page__day ${day.enabled ? "is-enabled" : "is-disabled"}`}>
                  <div className="schedules-page__day-name"><strong>{dayName}</strong>{editing && <button type="button" role="switch" aria-checked={day.enabled} aria-label={`${day.enabled ? "Desactivar" : "Activar"} ${dayName}`} className={`schedules-page__toggle ${day.enabled ? "is-on" : ""}`} onClick={() => toggleDay(dayIndex)}><span /></button>}{!editing && <span className={`schedules-page__day-status ${day.enabled ? "" : "is-off"}`}>{day.enabled ? "Activo" : "Sin atención"}</span>}</div>
                  <div className="schedules-page__ranges">
                    {day.enabled ? day.ranges.map((range, rangeIndex) => <div className="schedules-page__range" key={range.id ?? `${dayIndex}-${rangeIndex}`}>
                      {editing ? <>
                        <input aria-label={`${dayName}, inicio de franja ${rangeIndex + 1}`} type="time" required value={range.start} onChange={(event) => updateRange(dayIndex, rangeIndex, "start", event.target.value)} />
                        <span className="schedules-page__range-separator">a</span>
                        <input aria-label={`${dayName}, fin de franja ${rangeIndex + 1}`} type="time" required value={range.end} onChange={(event) => updateRange(dayIndex, rangeIndex, "end", event.target.value)} />
                        <button type="button" className="schedules-page__remove-range" aria-label={`Quitar franja ${rangeIndex + 1} del ${dayName}`} onClick={() => removeRange(dayIndex, rangeIndex)}><Trash2 size={16} /></button>
                      </> : <span className="schedules-page__range-readonly"><Clock3 size={15} />{range.start} – {range.end}<small>{intervalMinutes} min</small></span>}
                    </div>) : <p className="schedules-page__no-hours">No hay atención configurada</p>}
                  </div>
                  {editing && day.enabled && <button type="button" className="schedules-page__add-range" onClick={() => addRange(dayIndex)}><Plus size={15} />Agregar horario</button>}
                </div>;
              })}
            </div>
          </> : <div className="schedules-page__empty"><CalendarClock size={42} /><h2>{loading ? "Cargando configuración…" : "Seleccioná un veterinario"}</h2><p>Elegí un profesional de la lista para consultar o configurar su semana.</p></div>}
        </main>

        <aside className="schedules-page__information">
          <h2><Info size={17} />Información importante</h2>
          <article><CalendarClock size={18} /><div><strong>Horarios disponibles</strong><p>Solo se ofrecen las franjas configuradas que no tengan turnos asignados.</p></div></article>
          <article><Clock3 size={18} /><div><strong>Intervalo de atención</strong><p>Define la duración de cada turno disponible, por ejemplo, 30 minutos.</p></div></article>
          <article><RefreshCw size={18} /><div><strong>Actualización inmediata</strong><p>Los cambios guardados se usan en las próximas consultas de disponibilidad.</p></div></article>
          <p className="schedules-page__hint"><Check size={15} />Las franjas de un mismo día no pueden superponerse.</p>
        </aside>
      </div>
    </section>
  );
}

export default SchedulesPage;
