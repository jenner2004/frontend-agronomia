"use client";

import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import type { Catalogos } from "@/services/agronomia";
import { MESES, fechaCorta, hoy, inicioMes, sumarDias, sumarMeses } from "@/lib/fechas";
import { claseControl } from "./ui";
import { cn } from "@/lib/utils";

/**
 * Filtros comunes del módulo (HU02 y HU03): periodo, lote, tipo de actividad y
 * curso. El panel de inicio, los reportes y el historial usan esta misma barra
 * para que se filtre igual en todas partes.
 */

export type Periodo = "mes" | "mes_anterior" | "trimestre" | "anio" | "otro";

export const PERIODOS: { id: Periodo; texto: string }[] = [
  { id: "mes", texto: "Este mes" },
  { id: "mes_anterior", texto: "Mes anterior" },
  { id: "trimestre", texto: "Últimos 3 meses" },
  { id: "anio", texto: "Este año" },
  { id: "otro", texto: "Otro rango" },
];

export const finDeMes = (f: string) => sumarDias(sumarMeses(inicioMes(f), 1), -1);

export function rangoDe(periodo: Periodo, propio: { desde: string; hasta: string }) {
  const h = hoy();
  switch (periodo) {
    case "mes":
      return { desde: inicioMes(h), hasta: finDeMes(h) };
    case "mes_anterior": {
      const anterior = sumarMeses(inicioMes(h), -1);
      return { desde: anterior, hasta: finDeMes(anterior) };
    }
    case "trimestre":
      return { desde: sumarMeses(inicioMes(h), -2), hasta: finDeMes(h) };
    case "anio":
      return { desde: `${h.slice(0, 4)}-01-01`, hasta: `${h.slice(0, 4)}-12-31` };
    default:
      return propio;
  }
}

/** «octubre 2026» si el rango es un mes completo; si no, «1 oct 2026 – 25 oct 2026». */
export const textoPeriodo = (desde: string, hasta: string) =>
  desde === inicioMes(desde) && hasta === finDeMes(desde)
    ? `${MESES[Number(desde.slice(5, 7)) - 1]} ${desde.slice(0, 4)}`
    : `${fechaCorta(desde, true)} – ${fechaCorta(hasta, true)}`;

export interface EstadoFiltros {
  periodo: Periodo;
  propio: { desde: string; hasta: string };
  loteId: number | "";
  tipoId: number | "";
  cursoId: number | "";
}

/** Estado de la barra de filtros y el rango que resulta. */
export function useFiltros(inicial: Partial<EstadoFiltros> = {}) {
  const [estado, setEstado] = useState<EstadoFiltros>(() => ({
    periodo: "mes",
    propio: { desde: inicioMes(hoy()), hasta: hoy() },
    loteId: "",
    tipoId: "",
    cursoId: "",
    ...inicial,
  }));
  const { desde, hasta } = rangoDe(estado.periodo, estado.propio);
  const cambiar = (c: Partial<EstadoFiltros>) => setEstado((e) => ({ ...e, ...c }));
  const limpiar = () => cambiar({ periodo: "mes", loteId: "", tipoId: "", cursoId: "" });
  const activos = estado.periodo !== "mes" || !!estado.loteId || !!estado.tipoId || !!estado.cursoId;
  return { estado, cambiar, limpiar, activos, desde, hasta, rangoValido: !!desde && !!hasta && desde <= hasta };
}

export type Filtros = ReturnType<typeof useFiltros>;

/** Texto corto de los filtros aplicados (para el subtítulo y la impresión). */
export function resumenFiltros(f: Filtros, cat: Pick<Catalogos, "lotes" | "tipos" | "cursos">, conCurso = true) {
  const lote = cat.lotes.find((l) => l.id === f.estado.loteId);
  const tipo = cat.tipos.find((t) => t.id === f.estado.tipoId);
  const curso = conCurso ? cat.cursos.find((c) => c.id === f.estado.cursoId) : undefined;
  return [textoPeriodo(f.desde, f.hasta), lote?.nombre_lote, tipo?.nombre, curso?.nombre].filter(Boolean).join(" · ");
}

/**
 * En el celular los filtros ocupaban media pantalla antes del contenido: ahí
 * quedan plegados detrás de un botón «Filtros». En pantallas medianas y
 * grandes se ven siempre.
 */
export function FiltrosPlegables({
  activos,
  children,
  className,
}: {
  activos: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className={cn("space-y-2 print:hidden", className)}>
      <button
        type="button"
        onClick={() => setAbierto(!abierto)}
        aria-expanded={abierto}
        className="flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-bold text-foreground sm:hidden"
      >
        <SlidersHorizontal size={14} /> Filtros
        {activos && <span className="h-2 w-2 rounded-full bg-primary" aria-label="hay filtros aplicados" />}
      </button>
      <div className={cn("flex-wrap items-end gap-2 sm:flex", abierto ? "flex" : "hidden")}>{children}</div>
    </div>
  );
}

export function BarraFiltros({
  filtros,
  catalogos,
  conTipo = true,
  conCurso = false,
  loteObligatorio = false,
  textoCurso = "Todos los cursos",
  children,
}: {
  filtros: Filtros;
  catalogos: Pick<Catalogos, "lotes" | "tipos" | "cursos">;
  conTipo?: boolean;
  conCurso?: boolean;
  loteObligatorio?: boolean;
  textoCurso?: string;
  children?: React.ReactNode;
}) {
  const { estado, cambiar } = filtros;
  const control = cn(claseControl, "h-9 w-auto max-w-full");
  return (
    <FiltrosPlegables activos={filtros.activos}>
      <select
        className={control}
        value={estado.periodo}
        onChange={(e) => cambiar({ periodo: e.target.value as Periodo })}
        aria-label="Periodo"
      >
        {PERIODOS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.texto}
          </option>
        ))}
      </select>
      {estado.periodo === "otro" && (
        <>
          <input
            type="date"
            className={control}
            value={estado.propio.desde}
            max={estado.propio.hasta}
            onChange={(e) => cambiar({ propio: { ...estado.propio, desde: e.target.value } })}
            aria-label="Desde"
          />
          <input
            type="date"
            className={control}
            value={estado.propio.hasta}
            min={estado.propio.desde}
            onChange={(e) => cambiar({ propio: { ...estado.propio, hasta: e.target.value } })}
            aria-label="Hasta"
          />
        </>
      )}
      <select
        className={control}
        value={estado.loteId}
        onChange={(e) => cambiar({ loteId: e.target.value ? Number(e.target.value) : "" })}
        aria-label="Lote"
      >
        <option value="">{loteObligatorio ? "Elige un lote…" : "Todos los lotes"}</option>
        {catalogos.lotes.map((l) => (
          <option key={l.id} value={l.id}>
            {l.nombre_lote}
          </option>
        ))}
      </select>
      {conTipo && (
        <select
          className={control}
          value={estado.tipoId}
          onChange={(e) => cambiar({ tipoId: e.target.value ? Number(e.target.value) : "" })}
          aria-label="Tipo de actividad"
        >
          <option value="">Todos los tipos</option>
          {catalogos.tipos.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nombre}
            </option>
          ))}
        </select>
      )}
      {conCurso && (
        <select
          className={control}
          value={estado.cursoId}
          onChange={(e) => cambiar({ cursoId: e.target.value ? Number(e.target.value) : "" })}
          aria-label="Curso"
        >
          <option value="">{textoCurso}</option>
          {catalogos.cursos.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre} · {c.periodo}
            </option>
          ))}
        </select>
      )}
      {children}
      {filtros.activos && (
        <button
          type="button"
          onClick={filtros.limpiar}
          className="flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X size={14} /> Quitar filtros
        </button>
      )}
    </FiltrosPlegables>
  );
}

/** Filtros del panel como parámetros para abrir el historial con lo mismo (?reporte=historial&…). */
export function parametrosHistorial(f: Filtros) {
  const p = new URLSearchParams({ reporte: "historial", periodo: f.estado.periodo });
  if (f.estado.periodo === "otro") {
    p.set("desde", f.estado.propio.desde);
    p.set("hasta", f.estado.propio.hasta);
  }
  if (f.estado.loteId) p.set("lote", String(f.estado.loteId));
  if (f.estado.tipoId) p.set("tipo", String(f.estado.tipoId));
  return p.toString();
}

/** Lee de la URL los filtros que manda parametrosHistorial (los inválidos se ignoran). */
export function filtrosDeUrl(p: URLSearchParams): Partial<EstadoFiltros> {
  const fecha = (x: string | null) => (x && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : null);
  const entero = (x: string | null) => (Number(x) > 0 ? Number(x) : "");
  const periodo = PERIODOS.find((x) => x.id === p.get("periodo"))?.id;
  const desde = fecha(p.get("desde"));
  const hasta = fecha(p.get("hasta"));
  return {
    ...(periodo && { periodo }),
    ...(periodo === "otro" && desde && hasta && { propio: { desde, hasta } }),
    loteId: entero(p.get("lote")),
    tipoId: entero(p.get("tipo")),
  };
}
