"use client";

import { FormEvent, useState } from "react";
import { Camera, Loader2, Package, Pencil, Plus } from "lucide-react";
import { agro, nombreVisible, TipoConfig } from "@/services/agronomia";
import {
  Campo,
  Cargando,
  ErrorCarga,
  Modal,
  PuntoColor,
  claseBoton,
  claseBotonSecundario,
  claseControl,
  mensajeError,
  plural,
  useAvisos,
  useCarga,
} from "./ui";
import { cn } from "@/lib/utils";

const APPS = { PRODUCCION: "App de Producción", SANIDAD: "App de Sanidad" } as const;

type Datos = Pick<TipoConfig, "nombre" | "descripcion" | "color" | "consume_insumos" | "app_registro" | "fotos_minimas" | "estado">;

function Formulario({
  tipo,
  onCerrar,
  onGuardado,
}: {
  tipo: TipoConfig | null;
  onCerrar: () => void;
  onGuardado: (texto: string) => void;
}) {
  const [d, setD] = useState<Datos>(
    tipo ?? {
      nombre: "",
      descripcion: "",
      color: "#2E7D32",
      consume_insumos: false,
      app_registro: "PRODUCCION",
      fotos_minimas: 0,
      estado: "ACTIVO",
    },
  );
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Los tipos con campos acordados con Producción o Sanidad se ubican por su nombre.
  const nombreFijo = !!tipo?.campos.length || tipo?.app_registro === "SANIDAD";
  const appFija = !!tipo?.tareas;

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      await agro.guardarTipo({ ...d, descripcion: d.descripcion || undefined, color: d.color || undefined }, tipo?.id);
      onGuardado(tipo ? "Tipo de actividad actualizado" : "Tipo de actividad creado");
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={tipo ? `Editar «${nombreVisible(tipo.nombre)}»` : "Nuevo tipo de actividad"}
      subtitulo="Lo usan el calendario, las recomendaciones y las apps que registran las tareas"
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Cancelar
          </button>
          <button type="submit" form="form-tipo" disabled={guardando} className={claseBoton}>
            {guardando && <Loader2 size={16} className="animate-spin" />} Guardar
          </button>
        </>
      }
    >
      <form id="form-tipo" onSubmit={guardar} className="grid gap-4 sm:grid-cols-2">
        {error && (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive sm:col-span-2">
            {error}
          </p>
        )}
        <Campo
          etiqueta="Nombre"
          className="sm:col-span-2"
          ayuda={nombreFijo ? "No se puede cambiar: Producción o Sanidad ubican este tipo por su nombre." : undefined}
        >
          <input
            className={claseControl}
            value={d.nombre}
            minLength={3}
            maxLength={100}
            disabled={nombreFijo}
            onChange={(e) => setD({ ...d, nombre: e.target.value })}
            required
          />
        </Campo>
        <Campo etiqueta="Descripción" className="sm:col-span-2">
          <textarea
            className={cn(claseControl, "h-20 py-2")}
            value={d.descripcion ?? ""}
            maxLength={500}
            onChange={(e) => setD({ ...d, descripcion: e.target.value })}
          />
        </Campo>
        <Campo
          etiqueta="App que registra las tareas"
          ayuda={appFija ? "Ya hay tareas de este tipo: no se puede cambiar." : undefined}
        >
          <select
            className={claseControl}
            value={d.app_registro}
            disabled={appFija}
            onChange={(e) => setD({ ...d, app_registro: e.target.value as Datos["app_registro"] })}
          >
            {Object.entries(APPS).map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Fotos mínimas de evidencia" ayuda="Por tarea (0 = no exige). Máximo 5.">
          <input
            type="number"
            min={0}
            max={5}
            className={claseControl}
            value={d.fotos_minimas}
            onChange={(e) => setD({ ...d, fotos_minimas: Math.max(0, Math.min(5, Number(e.target.value) || 0)) })}
          />
        </Campo>
        <Campo etiqueta="Color en el calendario">
          <input
            type="color"
            className={cn(claseControl, "p-1")}
            value={d.color ?? "#64748b"}
            onChange={(e) => setD({ ...d, color: e.target.value.toUpperCase() })}
          />
        </Campo>
        <Campo etiqueta="Estado" ayuda="Un tipo inactivo ya no se puede elegir en actividades nuevas.">
          <select
            className={claseControl}
            value={d.estado}
            onChange={(e) => setD({ ...d, estado: e.target.value as Datos["estado"] })}
          >
            <option value="ACTIVO">Activo</option>
            <option value="INACTIVO">Inactivo</option>
          </select>
        </Campo>
        <label className="flex items-center gap-2 text-sm font-semibold text-foreground sm:col-span-2">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--primary)]"
            checked={d.consume_insumos}
            onChange={(e) => setD({ ...d, consume_insumos: e.target.checked })}
          />
          Consume insumos (se planifican y se descuentan del stock)
        </label>
      </form>
    </Modal>
  );
}

/** Catálogo de tipos de actividad con sus fotos mínimas (antes solo por SQL). */
export function TiposActividad() {
  const { datos, error, cargando, recargar } = useCarga(agro.tiposConfig);
  const [editar, setEditar] = useState<{ tipo: TipoConfig | null } | null>(null);
  const { mostrar, nodo } = useAvisos();

  if (error) return <ErrorCarga mensaje={error} onReintentar={recargar} />;
  if (cargando && !datos) return <Cargando />;

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card">
      {nodo}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h2 className="font-bold text-foreground">Tipos de actividad</h2>
          <p className="text-xs text-muted-foreground">
            Nombre, color, app que registra, insumos y fotos mínimas de evidencia de cada tipo.
          </p>
        </div>
        <button type="button" className={claseBoton} onClick={() => setEditar({ tipo: null })}>
          <Plus size={16} /> Nuevo tipo
        </button>
      </header>
      <ul className="divide-y divide-border">
        {datos?.map((t) => (
          <li key={t.id} className={cn("flex flex-wrap items-center gap-3 px-4 py-3", t.estado === "INACTIVO" && "opacity-60")}>
            <PuntoColor color={t.color} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-foreground">
                {nombreVisible(t.nombre)}
                {t.estado === "INACTIVO" && <span className="ml-2 text-xs font-semibold text-muted-foreground">Inactivo</span>}
              </p>
              <p className="text-xs text-muted-foreground">
                {APPS[t.app_registro]} · {plural(t.actividades, "actividad", "actividades")} ·{" "}
                {plural(t.campos.length, "dato que devuelve", "datos que devuelve")} el estudiante
              </p>
            </div>
            <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground" title="Fotos mínimas por tarea">
              <Camera size={14} /> {t.fotos_minimas}
            </span>
            {t.consume_insumos && (
              <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground" title="Consume insumos">
                <Package size={14} /> Insumos
              </span>
            )}
            <button
              type="button"
              onClick={() => setEditar({ tipo: t })}
              className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label={`Editar ${nombreVisible(t.nombre)}`}
            >
              <Pencil size={15} />
            </button>
          </li>
        ))}
      </ul>
      {editar && (
        <Formulario
          tipo={editar.tipo}
          onCerrar={() => setEditar(null)}
          onGuardado={(texto) => {
            setEditar(null);
            recargar();
            mostrar(texto);
          }}
        />
      )}
    </section>
  );
}
