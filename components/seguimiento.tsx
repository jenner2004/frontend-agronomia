"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Camera,
  ChevronDown,
  ClipboardCheck,
  ListTodo,
  Search,
} from "lucide-react";
import { agro, ResumenSeguimiento, SeguimientoActividad, SeguimientoEstudiante } from "@/services/agronomia";
import { fechaCorta, fechaRelativa } from "@/lib/fechas";
import { BarraFiltros, resumenFiltros, useFiltros } from "./filtros";
import { InsigniaSituacion } from "./reportes";
import { EnlaceShell, useSesion } from "./sesion";
import {
  Cargando,
  ErrorCarga,
  EstadoBadge,
  PrioridadBadge,
  PuntoColor,
  Vacio,
  claseBotonSecundario,
  claseControl,
  useCarga,
  plural,
} from "./ui";
import { cn } from "@/lib/utils";

const RUTA = "/dashboard/agronomia";

/** Valor que solo cambia cuando dejan de escribir. */
function useDebounce<T>(valor: T, ms: number) {
  const [v, setV] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setV(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return v;
}

const horaLocal = (iso: string) =>
  new Date(iso).toLocaleString("es-EC", { timeZone: "America/Guayaquil", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Cifra({ titulo, valor, tono }: { titulo: string; valor: number; tono?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-3 shadow-sm">
      <p className="text-[11px] font-bold text-muted-foreground">{titulo}</p>
      <p className={cn("mt-0.5 text-2xl font-black tabular-nums text-foreground", tono)}>{valor}</p>
    </div>
  );
}

/** Barra de avance: terminadas, en proceso y pendientes sobre el total de estudiantes. */
function BarraAvance({ r }: { r: ResumenSeguimiento }) {
  const parte = (n: number) => `${(n / Math.max(r.tareas, 1)) * 100}%`;
  return (
    <div
      className="flex h-2 w-full overflow-hidden rounded-full bg-muted"
      role="img"
      aria-label={`${r.terminadas} de ${r.tareas} terminadas, ${r.en_proceso} en proceso`}
    >
      <span className="bg-primary" style={{ width: parte(r.terminadas) }} />
      <span className="bg-info" style={{ width: parte(r.en_proceso) }} />
    </div>
  );
}

function FilaEstudiante({ e, a }: { e: SeguimientoEstudiante; a: SeguimientoActividad }) {
  const produccion = a.app_registro === "PRODUCCION";
  const faltanFotos = e.fotos_minimas > 0 && e.fotos_visibles < e.fotos_minimas;
  return (
    <tr className="border-t border-border align-top">
      <td className="px-3 py-2 font-semibold text-foreground">{e.nombre}</td>
      <td className="px-3 py-2">
        <div className="flex flex-wrap gap-1">
          <EstadoBadge estado={e.estado} />
          {e.situacion !== "EN_CURSO" && <InsigniaSituacion situacion={e.situacion} />}
        </div>
        {e.finalizada && <p className="mt-0.5 text-[11px] text-muted-foreground">Terminó el {fechaCorta(e.finalizada)}</p>}
      </td>
      <td className="px-3 py-2 tabular-nums">
        {produccion ? (
          <>
            {e.plantas_registradas}
            {a.plantas_objetivo ? ` de ${a.plantas_objetivo}` : ""}
            <span className="text-muted-foreground"> {e.plantas_registradas === 1 && !a.plantas_objetivo ? "planta" : "plantas"}</span>
          </>
        ) : (
          <span className="text-muted-foreground">En la app de Sanidad</span>
        )}
      </td>
      <td className="px-3 py-2 text-xs">
        {e.por_revisar + e.validados + e.anulados === 0 ? (
          <span className="text-muted-foreground">Sin registros</span>
        ) : (
          <div className="flex flex-wrap gap-x-2">
            {e.por_revisar > 0 && <span className="font-bold text-warning-foreground dark:text-warning">{e.por_revisar} por revisar</span>}
            {e.validados > 0 && <span className="text-primary">{plural(e.validados, "validado", "validados")}</span>}
            {e.anulados > 0 && <span className="text-destructive">{plural(e.anulados, "anulado", "anulados")}</span>}
          </div>
        )}
        {e.ultimo_registro && <p className="text-[11px] text-muted-foreground">Último: {horaLocal(e.ultimo_registro)}</p>}
      </td>
      <td className="px-3 py-2 text-xs tabular-nums">
        {e.fotos_minimas === 0 && e.fotos_visibles === 0 ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          <span className={cn("flex items-center gap-1 font-semibold", faltanFotos ? "text-destructive" : "text-foreground")}>
            <Camera size={13} /> {e.fotos_visibles}
            {e.fotos_minimas > 0 && ` / ${e.fotos_minimas}`}
          </span>
        )}
      </td>
    </tr>
  );
}

function TarjetaActividad({ a, inicialAbierta }: { a: SeguimientoActividad; inicialAbierta: boolean }) {
  const [abierta, setAbierta] = useState(inicialAbierta);
  const r = a.resumen;
  const partes = [
    `${r.terminadas} de ${r.tareas} ${r.tareas === 1 ? "terminada" : "terminadas"}`,
    r.en_proceso > 0 && `${r.en_proceso} en proceso`,
    r.pendientes > 0 && `${r.pendientes} sin empezar`,
  ].filter(Boolean);
  return (
    <li className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <button
        type="button"
        onClick={() => setAbierta(!abierta)}
        aria-expanded={abierta}
        className="flex w-full flex-col gap-2 px-4 py-3 text-left transition-colors hover:bg-muted/40"
      >
        <div className="flex w-full flex-wrap items-start gap-2">
          <PuntoColor color={a.color} />
          <div className="min-w-0 flex-1">
            <p className="font-bold text-foreground">{a.actividad}</p>
            <p className="text-xs text-muted-foreground">
              {a.tipo} · {a.lote} · {fechaRelativa(a.fecha)}
              {a.hora_inicio && ` ${a.hora_inicio}`}
              {a.curso && ` · ${a.curso}`}
              {a.creado_por && ` · por ${a.creado_por}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {a.prioridad !== "MEDIA" && <PrioridadBadge prioridad={a.prioridad} />}
            {r.vencidas > 0 && (
              <span className="flex items-center gap-1 rounded-md bg-destructive/10 px-2 py-0.5 text-[11px] font-bold text-destructive">
                <AlertTriangle size={12} /> {plural(r.vencidas, "vencida", "vencidas")}
              </span>
            )}
            {r.por_revisar > 0 && (
              <span className="rounded-md bg-warning/15 px-2 py-0.5 text-[11px] font-bold text-warning-foreground dark:text-warning">
                {r.por_revisar} por revisar
              </span>
            )}
            <ChevronDown size={16} className={cn("text-muted-foreground transition-transform", abierta && "rotate-180")} />
          </div>
        </div>
        <BarraAvance r={r} />
        <p className="text-[11px] font-semibold text-muted-foreground">{partes.join(" · ")}</p>
      </button>
      {abierta && (
        <div className="border-t border-border">
          <div className="custom-scrollbar overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-muted/50 text-left text-[11px] font-black text-muted-foreground uppercase">
                <tr>
                  <th className="px-3 py-2">Estudiante</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2">Avance</th>
                  <th className="px-3 py-2">Registros</th>
                  <th className="px-3 py-2">Fotos</th>
                </tr>
              </thead>
              <tbody>
                {a.estudiantes.map((e) => (
                  <FilaEstudiante key={e.tarea_id} e={e} a={a} />
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border px-4 py-3">
            {a.planificacion_id && (
              <EnlaceShell
                href={`${RUTA}/calendario?fecha=${a.fecha_inicio}&actividad=${a.planificacion_id}`}
                className={cn(claseBotonSecundario, "h-8 text-xs")}
              >
                <CalendarDays size={14} /> Abrir en el calendario
              </EnlaceShell>
            )}
            {r.por_revisar > 0 && (
              <EnlaceShell href={`${RUTA}/resultados`} className={cn(claseBotonSecundario, "h-8 text-xs")}>
                <ClipboardCheck size={14} /> Revisar resultados
              </EnlaceShell>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

/**
 * Seguimiento de las tareas asignadas: el docente ve cómo va cada estudiante
 * con cada actividad (sin empezar, en proceso, terminada, vencida), cuántas
 * plantas registró, qué falta revisar y si tiene las fotos mínimas.
 */
export function SeguimientoTareas() {
  const { perfil } = useSesion();
  const catalogos = useCarga(agro.catalogos);
  const filtros = useFiltros();
  const [estado, setEstado] = useState<"ABIERTAS" | "TODAS">("ABIERTAS");
  const [mias, setMias] = useState(perfil.rol !== "ADMINISTRADOR");
  const [texto, setTexto] = useState("");
  const busqueda = useDebounce(texto.trim(), 400);
  const { desde, hasta, estado: f, rangoValido } = filtros;

  const datos = useCarga(
    () =>
      rangoValido
        ? agro.seguimiento({
            desde,
            hasta,
            lote_id: f.loteId || undefined,
            tipo_tarea_id: f.tipoId || undefined,
            curso_id: f.cursoId || undefined,
            busqueda: busqueda.length >= 2 ? busqueda : undefined,
            estado,
            mias,
          })
        : Promise.resolve(null),
    [desde, hasta, f.loteId, f.tipoId, f.cursoId, busqueda, estado, mias, rangoValido],
  );

  if (catalogos.error) return <ErrorCarga mensaje={catalogos.error} onReintentar={catalogos.recargar} />;
  if (!catalogos.datos) return <Cargando />;
  const cat = catalogos.datos;
  const s = datos.datos;

  return (
    <div className="space-y-4">
      <BarraFiltros filtros={filtros} catalogos={cat} conCurso textoCurso="Todos los cursos">
        <div className="flex h-9 rounded-lg border border-border bg-card p-0.5" role="group" aria-label="Qué tareas mostrar">
          {(
            [
              ["ABIERTAS", "Sin terminar"],
              ["TODAS", "Todas"],
            ] as const
          ).map(([v, t]) => (
            <button
              key={v}
              type="button"
              aria-pressed={estado === v}
              onClick={() => setEstado(v)}
              className={cn(
                "rounded-md px-3 text-xs font-bold transition-colors",
                estado === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <label className="flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-bold text-foreground">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--primary)]"
            checked={mias}
            onChange={(e) => setMias(e.target.checked)}
          />
          Solo las que planifiqué
        </label>
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            role="searchbox"
            className={cn(claseControl, "h-9 w-56 pl-8")}
            placeholder="Buscar actividad o estudiante…"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-label="Buscar actividad o estudiante"
            maxLength={100}
          />
        </div>
      </BarraFiltros>

      <p className="text-xs text-muted-foreground">
        {resumenFiltros(filtros, cat)}
        {estado === "ABIERTAS" && " · también las de fechas anteriores que siguen sin terminar"}
      </p>

      {datos.error ? (
        <ErrorCarga mensaje={datos.error} onReintentar={datos.recargar} />
      ) : !s ? (
        <Cargando />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Cifra titulo="Actividades" valor={s.resumen.actividades} />
            <Cifra titulo="Sin empezar" valor={s.resumen.pendientes} />
            <Cifra titulo="En proceso" valor={s.resumen.en_proceso} tono="text-info" />
            <Cifra titulo="Vencidas" valor={s.resumen.vencidas} tono={s.resumen.vencidas ? "text-destructive" : undefined} />
            <Cifra titulo="Terminadas" valor={s.resumen.terminadas} tono="text-primary" />
            <Cifra titulo="Registros por revisar" valor={s.resumen.por_revisar} />
          </div>
          {s.limitado && (
            <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs font-semibold text-foreground">
              Se muestran las primeras 2000 tareas: acota el periodo o filtra por lote.
            </p>
          )}
          {s.actividades.length === 0 ? (
            <Vacio
              icono={<ListTodo size={22} />}
              titulo={estado === "ABIERTAS" ? "No hay tareas sin terminar" : "No hay tareas asignadas"}
              texto="Prueba con otro periodo o quita los filtros. Las actividades sin estudiantes asignados no salen aquí: están en el calendario."
            />
          ) : (
            <ul className="space-y-3" aria-busy={datos.cargando}>
              {s.actividades.map((a, i) => (
                <TarjetaActividad
                  key={a.planificacion_id ? `p${a.planificacion_id}` : `t${a.estudiantes[0].tarea_id}`}
                  a={a}
                  inicialAbierta={i < 3 && a.abierta}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
