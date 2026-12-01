import { useEffect, useState } from "react";
import { Pencil, Plus, Save, Trash2, X } from "lucide-react";
import axiosInstance from "../../../core/api/axiosInstance";
import "../styles/SpecialtiesPage.scss";

interface Specialty { id_especialidad: number; nombre: string; descripcion: string | null }
interface Envelope<T> { status: string; message?: string; data?: T }

export default function SpecialtiesPage() {
  const [items, setItems] = useState<Specialty[]>([]);
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const load = async () => {
    try { const result = await axiosInstance.get<Envelope<Specialty[]>>("/especialidades"); setItems(result.data.data ?? []); setError(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudieron cargar las especialidades."); }
  };
  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, []);
  const reset = () => { setNombre(""); setDescripcion(""); setEditingId(null); setFormOpen(false); };
  const save = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const payload = { nombre: nombre.trim(), descripcion: descripcion.trim() || null };
      if (editingId) await axiosInstance.put(`/especialidades/${editingId}`, payload);
      else await axiosInstance.post("/especialidades", payload);
      reset(); await load();
    } catch (reason) {
      const serverMessage = typeof reason === "object" && reason && "response" in reason ? (reason as { response?: { data?: { message?: string } } }).response?.data?.message : undefined;
      setError(serverMessage || (reason instanceof Error ? reason.message : "No se pudo guardar la especialidad."));
    } finally { setBusy(false); }
  };
  const remove = async (id: number) => {
    if (!window.confirm("¿Dar de baja esta especialidad?")) return;
    try { await axiosInstance.delete(`/especialidades/${id}`); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo dar de baja."); }
  };
  return <section className="specialties-page"><header><div><span>CONFIGURACIÓN</span><h1>Especialidades</h1><p>Administrá el catálogo asignado al equipo veterinario.</p></div><button type="button" className="specialties-page__add" onClick={() => { setEditingId(null); setNombre(""); setDescripcion(""); setFormOpen(true); }}><Plus size={17} />Agregar especialidad</button></header>
    {error && <p role="alert" className="specialties-page__error">{error}</p>}
    {formOpen && <form onSubmit={save} className="specialties-page__form"><h2>{editingId ? "Editar especialidad" : "Nueva especialidad"}</h2><label>Nombre<input value={nombre} onChange={(event) => setNombre(event.target.value)} required maxLength={100} autoFocus /></label><label>Descripción<textarea value={descripcion} onChange={(event) => setDescripcion(event.target.value)} rows={2} /></label><div><button type="submit" disabled={busy}><Save size={16} />{editingId ? "Guardar cambios" : "Guardar especialidad"}</button><button type="button" onClick={reset}><X size={16} />Cancelar</button></div></form>}
    <div className="specialties-page__list-heading"><h2>Listado de especialidades</h2><span>{items.length} activas</span></div>
    <div className="specialties-page__list">{items.map((item) => <article key={item.id_especialidad}><div><h2>{item.nombre}</h2><p>{item.descripcion || "Sin descripción"}</p></div><div><button type="button" aria-label={`Editar ${item.nombre}`} onClick={() => { setEditingId(item.id_especialidad); setNombre(item.nombre); setDescripcion(item.descripcion ?? ""); setFormOpen(true); }}><Pencil size={16} />Editar</button><button type="button" aria-label={`Dar de baja ${item.nombre}`} onClick={() => void remove(item.id_especialidad)}><Trash2 size={16} />Dar de baja</button></div></article>)}{!items.length && <p>No hay especialidades activas.</p>}</div>
  </section>;
}
