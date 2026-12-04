"use client";

import { Fragment, ReactNode, useEffect, useState } from "react";
import {
  BookOpenCheck,
  ChevronDown,
  ClipboardCheck,
  Download,
  GraduationCap,
  History,
  Lightbulb,
  Map as MapIcon,
  Package,
  Printer,
  Search,
} from "lucide-react";
import {
  agro,
  Conteo,
  FilaHistorial,
  FiltroReporte,
  ReporteCumplimiento,
  ReporteEstudiantes,
  ReporteHistorial,
  ReporteInsumos,
  ReporteLote,
  ReporteRecomendaciones,
  SemanaAmbiente,
  Situacion,
} from "@/services/agronomia";
import { edadTexto, etapaCultivo, fechaCorta, sumarDias } from "@/lib/fechas";
import { BarraFiltros, EstadoFiltros, filtrosDeUrl, resumenFiltros, useFiltros } from "./filtros";
import { ColumnaCsv, descargarCsv } from "@/lib/csv";
import {
  Cargando,
  ErrorCarga,
  MarcaPrioridad,
  PrioridadBadge,
  PuntoColor,
  Vacio,
  claseBotonSecundario,
  claseControl,
  useCarga,
} from "./ui";
import { ListaAfectaciones } from "./afectaciones";
import { valorConUnidad } from "./condiciones";
import { cn } from "@/lib/utils";

// ------------------------------------------------------------------ filtros

type Pestana = "cumplimiento" | "insumos" | "lote" | "historial" | "estudiantes" | "recomendaciones";

const PESTANAS: { id: Pestana; texto: string; icono: ReactNode; usaCurso: boolean; usaTipo: boolean }[] = [
  { id: "cumplimiento", texto: "Cumplimiento", icono: <ClipboardCheck size={15} />, usaCurso: true, usaTipo: true },
  { id: "historial", texto: "Historial de actividades", icono: <History size={15} />, usaCurso: true, usaTipo: true },
  { id: "lote", texto: "Hoja de vida del lote", icono: <MapIcon size={15} />, usaCurso: false, usaTipo: true },
  { id: "insumos", texto: "Insumos", icono: <Package size={15} />, usaCurso: false, usaTipo: false },
  { id: "estudiantes", texto: "Estudiantes", icono: <GraduationCap size={15} />, usaCurso: true, usaTipo: true },
  { id: "recomendaciones", texto: "Recomendaciones", icono: <Lightbulb size={15} />, usaCurso: false, usaTipo: false },
];

// ------------------------------------------------------------------ situaciones

/** Situación de una tarea. «Vencida» la calcula el sistema; la prioridad la elige el docente. */
export const SITUACIONES: { clave: keyof Conteo; situacion: Situacion; texto: string; barra: string; insignia: string }[] = [
  { clave: "a_tiempo", situacion: "A_TIEMPO", texto: "A tiempo", barra: "bg-primary", insignia: "bg-success/20 text-primary" },
  { clave: "con_atraso", situacion: "CON_ATRASO", texto: "Con atraso", barra: "bg-warning", insignia: "bg-warning/15 text-warning-foreground dark:text-warning" },
  { clave: "sin_fecha", situacion: "SIN_FECHA", texto: "Terminada (sin fecha)", barra: "bg-primary/40", insignia: "bg-muted text-foreground" },
  { clave: "vencidas", situacion: "VENCIDA", texto: "Vencida", barra: "bg-destructive", insignia: "bg-destructive/10 text-destructive" },
  { clave: "en_curso", situacion: "EN_CURSO", texto: "En curso", barra: "bg-info", insignia: "bg-info/15 text-info" },
  { clave: "canceladas", situacion: "CANCELADA", texto: "Cancelada", barra: "bg-muted-foreground/40", insignia: "bg-muted text-muted-foreground" },
];
const SITUACION = Object.fromEntries(SITUACIONES.map((s) => [s.situacion, s]));

export function InsigniaSituacion({ situacion }: { situacion: Situacion }) {
  const s = SITUACION[situacion];
  return <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${s.insignia}`}>{s.texto}</span>;
}

const pct = (v: number | null) => (v === null ? "—" : `${v} %`);

// ------------------------------------------------------------------ piezas comunes

function Tarjeta({ titulo, valor, detalle }: { titulo: string; valor: ReactNode; detalle?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm print:shadow-none">
      <p className="text-xs font-bold text-muted-foreground">{titulo}</p>
      <p className="mt-1 text-2xl font-black tracking-tight text-foreground tabular-nums">{valor}</p>
      {detalle && <p className="mt-0.5 text-[11px] text-muted-foreground">{detalle}</p>}
    </div>
  );
}

function Seccion({ titulo, children, accion }: { titulo: string; children: ReactNode; accion?: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm print:break-inside-avoid print:shadow-none">
      <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h3 className="text-sm font-black text-foreground">{titulo}</h3>
        {accion}
      </header>
      {children}
    </section>
  );
}

/** Barra horizontal de 0 a 100 %. */
function Porcentaje({ valor }: { valor: number | null }) {
  if (valor === null) return <span className="text-muted-foreground">—</span>;
  const color = valor >= 80 ? "bg-primary" : valor >= 50 ? "bg-warning" : "bg-destructive";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${valor}%` }} />
      </div>
      <span className="w-12 text-right whitespace-nowrap tabular-nums">{valor} %</span>
    </div>
  );
}

/** Barra apilada con la proporción de cada situación. */
export function BarraSituaciones({ c }: { c: Conteo }) {
  if (!c.total) return null;
  const partes = SITUACIONES.filter((s) => (c[s.clave] as number) > 0);
  return (
    <div className="space-y-2 px-4 py-4">
      <div className="flex h-3 overflow-hidden rounded-full bg-muted">
        {partes.map((s) => (
          <div
            key={s.clave}
            className={s.barra}
            style={{ width: `${((c[s.clave] as number) / c.total) * 100}%` }}
            title={`${s.texto}: ${c[s.clave]}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {partes.map((s) => (
          <span key={s.clave} className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${s.barra}`} /> {s.texto}: <b className="text-foreground">{c[s.clave]}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

const claseTabla = "w-full text-left text-sm";
const claseCabecera = "border-b border-border bg-muted/40 text-[11px] font-bold text-muted-foreground uppercase";
const claseFila = "border-b border-border/70 last:border-0";

/** Tabla de conteos (por lote, por tipo, por prioridad, por estudiante). */
function TablaConteo<T extends Conteo>({
  filas,
  primera,
  celda,
  otras,
}: {
  filas: T[];
  primera: string;
  celda: (f: T) => ReactNode;
  otras?: { titulo: string; valor: (f: T) => ReactNode }[];
}) {
  return (
    <div className="custom-scrollbar overflow-x-auto">
      <table className={claseTabla}>
        <thead className={claseCabecera}>
          <tr>
            <th className="px-4 py-2.5">{primera}</th>
            {otras?.map((o) => (
              <th key={o.titulo} className="px-3 py-2.5">
                {o.titulo}
              </th>
            ))}
            <th className="px-3 py-2.5 text-right">Total</th>
            <th className="px-3 py-2.5 text-right">A tiempo</th>
            <th className="px-3 py-2.5 text-right">Con atraso</th>
            <th className="px-3 py-2.5 text-right">Sin fecha</th>
            <th className="px-3 py-2.5 text-right">Vencidas</th>
            <th className="px-3 py-2.5 text-right">En curso</th>
            <th className="px-3 py-2.5 text-right" title="Terminadas con el resultado validado">Validadas</th>
            <th className="px-3 py-2.5">Cumplimiento</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i} className={claseFila}>
              <td className="px-4 py-2.5 font-semibold text-foreground">{celda(f)}</td>
              {otras?.map((o) => (
                <td key={o.titulo} className="px-3 py-2.5 text-muted-foreground">
                  {o.valor(f)}
                </td>
              ))}
              <td className="px-3 py-2.5 text-right tabular-nums">{f.total}</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{f.a_tiempo}</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{f.con_atraso}</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{f.sin_fecha}</td>
              <td className={cn("px-3 py-2.5 text-right tabular-nums", f.vencidas > 0 && "font-bold text-destructive")}>
                {f.vencidas}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums">{f.en_curso}</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{f.validadas}</td>
              <td className="px-3 py-2.5">
                <Porcentaje valor={f.cumplimiento} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const COLUMNAS_CONTEO: ColumnaCsv<Conteo>[] = [
  { titulo: "Total", valor: (f) => f.total },
  { titulo: "A tiempo", valor: (f) => f.a_tiempo },
  { titulo: "Con atraso", valor: (f) => f.con_atraso },
  { titulo: "Terminadas sin fecha", valor: (f) => f.sin_fecha },
  { titulo: "Vencidas", valor: (f) => f.vencidas },
  { titulo: "En curso", valor: (f) => f.en_curso },
  { titulo: "Validadas", valor: (f) => f.validadas },
  { titulo: "Canceladas", valor: (f) => f.canceladas },
  { titulo: "Cumplimiento %", valor: (f) => f.cumplimiento },
  { titulo: "Puntualidad %", valor: (f) => f.puntualidad },
];

const NOTA_SIN_FECHA =
  "«Sin fecha»: tareas terminadas antes de que el sistema registrara cuándo se terminan; cuentan como cumplidas, pero no se sabe si fue a tiempo.";

// ------------------------------------------------------------------ 1. cumplimiento

function VistaCumplimiento({ d }: { d: ReporteCumplimiento }) {
  const r = d.resumen;
  if (!r.total && !r.actividades_sin_asignar)
    return <Vacio icono={<ClipboardCheck size={22} />} titulo="Sin tareas en el periodo" texto="Cambia el periodo o los filtros." />;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tarjeta titulo="Cumplimiento" valor={pct(r.cumplimiento)} detalle={`${r.terminadas} terminadas de ${r.terminadas + r.vencidas} que ya vencían`} />
        <Tarjeta titulo="Puntualidad" valor={pct(r.puntualidad)} detalle={`${r.a_tiempo} a tiempo de ${r.a_tiempo + r.con_atraso} con fecha conocida`} />
        <Tarjeta titulo="Vencidas sin terminar (del periodo)" valor={r.vencidas} detalle={`${r.en_curso} todavía en curso · ${r.validadas} de ${r.terminadas} terminadas con resultado validado`} />
        <Tarjeta
          titulo="Actividades sin asignar"
          valor={r.actividades_sin_asignar ?? "—"}
          detalle={r.actividades_sin_asignar === null ? "No aplica al filtrar por curso" : "Nadie las tiene a cargo"}
        />
      </div>
      <Seccion titulo={`Tareas del periodo (${r.total})`}>
        <BarraSituaciones c={r} />
      </Seccion>
      <Seccion titulo="Por lote">
        <TablaConteo filas={d.por_lote} primera="Lote" celda={(f) => f.lote} />
      </Seccion>
      {/* Una debajo de otra: con 9 columnas no caben dos tablas lado a lado. */}
      <div className="grid gap-4">
        <Seccion titulo="Por tipo de actividad">
          <TablaConteo
            filas={d.por_tipo}
            primera="Tipo"
            celda={(f) => (
              <span className="flex items-center gap-2">
                <PuntoColor color={f.color} /> {f.tipo}
              </span>
            )}
          />
        </Seccion>
        <Seccion titulo="Por prioridad (la elige el docente)">
          <TablaConteo
            filas={d.por_prioridad}
            primera="Prioridad"
            celda={(f) => <PrioridadBadge prioridad={f.prioridad} />}
          />
        </Seccion>
      </div>
      {r.sin_fecha > 0 && <p className="text-xs text-muted-foreground">{NOTA_SIN_FECHA}</p>}
    </div>
  );
}

const csvCumplimiento = (d: ReporteCumplimiento) => {
  type Fila = Conteo & { grupo: string; nombre: string };
  const filas: Fila[] = [
    { ...d.resumen, grupo: "Total", nombre: "Todas" },
    ...d.por_lote.map((f) => ({ ...f, grupo: "Lote", nombre: f.lote })),
    ...d.por_tipo.map((f) => ({ ...f, grupo: "Tipo", nombre: f.tipo })),
    ...d.por_prioridad.map((f) => ({ ...f, grupo: "Prioridad", nombre: f.prioridad })),
  ];
  return {
    columnas: [
      { titulo: "Agrupado por", valor: (f: Fila) => f.grupo },
      { titulo: "Nombre", valor: (f: Fila) => f.nombre },
      ...(COLUMNAS_CONTEO as ColumnaCsv<Fila>[]),
    ],
    filas,
  };
};

// ------------------------------------------------------------------ 2. insumos

function VistaInsumos({ d }: { d: ReporteInsumos }) {
  if (!d.insumos.length)
    return <Vacio icono={<Package size={22} />} titulo="No hay insumos registrados" texto="Regístralos en el apartado Insumos." />;
  const bajos = d.insumos.filter((i) => i.estado === "ACTIVO" && i.stock_minimo > 0 && i.stock_actual <= i.stock_minimo);
  const maximo = Math.max(1, ...d.insumos.flatMap((i) => [i.planificado, i.usado]));
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tarjeta titulo="Insumos con movimiento" valor={d.insumos.filter((i) => i.planificado || i.usado || i.entradas).length} />
        <Tarjeta titulo="Bajo el stock mínimo" valor={bajos.length} detalle={bajos.map((i) => i.nombre).join(", ") || "Ninguno"} />
        <Tarjeta titulo="Usado más de lo planificado" valor={d.insumos.filter((i) => i.usado > i.planificado).length} />
        <Tarjeta titulo="Ajustes por conteo" valor={d.insumos.reduce((s, i) => s + i.ajustes, 0)} />
      </div>
      <Seccion titulo="Planificado frente a usado">
        <div className="custom-scrollbar overflow-x-auto">
          <table className={claseTabla}>
            <thead className={claseCabecera}>
              <tr>
                <th className="px-4 py-2.5">Insumo</th>
                <th className="px-3 py-2.5">Planificado / usado</th>
                <th className="px-3 py-2.5 text-right">Diferencia</th>
                <th className="px-3 py-2.5 text-right">Entradas</th>
                <th className="px-3 py-2.5 text-right">Ajustes</th>
                <th className="px-3 py-2.5 text-right">Stock</th>
                <th className="px-3 py-2.5 text-right">Mínimo</th>
              </tr>
            </thead>
            <tbody>
              {d.insumos.map((i) => {
                const diferencia = Math.round((i.usado - i.planificado) * 100) / 100;
                const bajo = i.stock_minimo > 0 && i.stock_actual <= i.stock_minimo;
                return (
                  <tr key={i.id} className={claseFila}>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-foreground">{i.nombre}</p>
                      <p className="text-[11px] text-muted-foreground capitalize">
                        {i.categoria.toLowerCase()}
                        {i.estado === "INACTIVO" && " · inactivo"}
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="w-40 space-y-1">
                        <div className="flex items-center gap-2 text-[11px]">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-info" style={{ width: `${(i.planificado / maximo) * 100}%` }} />
                          </div>
                          <span className="w-16 text-right tabular-nums">{i.planificado} {i.unidad}</span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px]">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-primary" style={{ width: `${(i.usado / maximo) * 100}%` }} />
                          </div>
                          <span className="w-16 text-right tabular-nums">{i.usado} {i.unidad}</span>
                        </div>
                      </div>
                    </td>
                    <td className={cn("px-3 py-2.5 text-right tabular-nums", diferencia > 0 && "font-bold text-warning-foreground dark:text-warning")}>
                      {diferencia > 0 ? `+${diferencia}` : diferencia}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{i.entradas}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{i.ajustes}</td>
                    <td className={cn("px-3 py-2.5 text-right tabular-nums", bajo && "font-bold text-destructive")}>
                      {i.stock_actual} {i.unidad}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{i.stock_minimo}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="flex gap-4 border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-info" /> Planificado (actividades activas)</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" /> Usado (registrado por los estudiantes)</span>
          <span>Entradas = compras y stock inicial</span>
        </p>
      </Seccion>
      <Seccion titulo="Consumo por lote">
        {d.por_lote.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-muted-foreground">Ningún lote tuvo insumos planificados ni usados en el periodo.</p>
        ) : (
          <table className={claseTabla}>
            <thead className={claseCabecera}>
              <tr>
                <th className="px-4 py-2.5">Lote</th>
                <th className="px-3 py-2.5">Insumo</th>
                <th className="px-3 py-2.5 text-right">Planificado</th>
                <th className="px-3 py-2.5 text-right">Usado</th>
              </tr>
            </thead>
            <tbody>
              {d.por_lote.map((f, i) => (
                <tr key={i} className={claseFila}>
                  <td className="px-4 py-2.5 font-semibold">{f.lote}</td>
                  <td className="px-3 py-2.5">{f.insumo}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{f.planificado} {f.unidad}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{f.usado} {f.unidad}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Seccion>
    </div>
  );
}

const csvInsumos = (d: ReporteInsumos) => {
  type Fila = ReporteInsumos["insumos"][number];
  const columnas: ColumnaCsv<Fila>[] = [
    { titulo: "Insumo", valor: (f) => f.nombre },
    { titulo: "Categoría", valor: (f) => f.categoria },
    { titulo: "Unidad", valor: (f) => f.unidad },
    { titulo: "Planificado", valor: (f) => f.planificado },
    { titulo: "Usado", valor: (f) => f.usado },
    { titulo: "Diferencia", valor: (f) => Math.round((f.usado - f.planificado) * 100) / 100 },
    { titulo: "Entradas", valor: (f) => f.entradas },
    { titulo: "Ajustes", valor: (f) => f.ajustes },
    { titulo: "Stock actual", valor: (f) => f.stock_actual },
    { titulo: "Stock mínimo", valor: (f) => f.stock_minimo },
    { titulo: "Estado", valor: (f) => f.estado },
  ];
  return { columnas, filas: d.insumos };
};

// ------------------------------------------------------------------ 3. hoja de vida del lote

function VistaLote({ d }: { d: ReporteLote }) {
  const l = d.lote;
  return (
    <div className="space-y-4">
      <Seccion titulo={`${l.codigo_lote} · ${l.nombre_lote}`}>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 px-4 py-4 text-sm sm:grid-cols-4">
          {[
            ["Etapa", etapaCultivo(l.etapa, l.edad_meses)],
            ["Edad", l.etapa === "PLANTADO" ? edadTexto(l.edad_meses) : "—"],
            ["Siembra", l.fecha_siembra ? `${fechaCorta(l.fecha_siembra, true)}${l.fecha_siembra_estimada ? " (estimada)" : ""}` : "—"],
            ["Árboles", l.cantidad_arboles ?? "—"],
            ["Área", l.area_hectareas ? `${l.area_hectareas} ha` : "—"],
            ["Variedad", l.variedad ?? "—"],
            ["Ubicación", l.ubicacion ?? "—"],
            ["Estado", l.estado === "ACTIVO" ? "Activo" : "Inactivo"],
          ].map(([k, v]) => (
            <div key={String(k)}>
              <dt className="text-[11px] font-bold text-muted-foreground">{k}</dt>
              <dd className="font-semibold text-foreground">{v}</dd>
            </div>
          ))}
        </dl>
        <BarraSituaciones c={d.resumen} />
      </Seccion>
      <Seccion titulo={`Actividades del periodo (${d.actividades.length})`}>
        {d.actividades.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-muted-foreground">No hubo actividades planificadas en este lote en el periodo.</p>
        ) : (
          <ol className="divide-y divide-border">
            {d.actividades.map((a) => (
              <li key={a.id} className={cn("space-y-2 px-4 py-3 print:break-inside-avoid", a.estado === "CANCELADA" && "opacity-60")}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-24 shrink-0 text-xs font-bold text-muted-foreground tabular-nums">
                    {fechaCorta(a.fecha, true)}
                  </span>
                  <PuntoColor color={a.color} />
                  <MarcaPrioridad prioridad={a.prioridad} />
                  <span className="font-bold text-foreground">{a.titulo}</span>
                  <span className="text-xs text-muted-foreground">· {a.tipo}</span>
                  {a.estado === "CANCELADA" && (
                    <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">Cancelada</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs sm:pl-[6.5rem]">
                  {a.asignados.length === 0 ? (
                    <span className="text-muted-foreground">Sin estudiantes asignados</span>
                  ) : (
                    a.asignados.map((x, i) => (
                      <span key={i} className="flex items-center gap-1.5">
                        {x.nombre} <InsigniaSituacion situacion={x.situacion} />
                        {x.finalizada && <span className="text-muted-foreground">({fechaCorta(x.finalizada)})</span>}
                      </span>
                    ))
                  )}
                </div>
                {a.insumos.length > 0 && (
                  <p className="text-xs text-muted-foreground sm:pl-[6.5rem]">
                    Insumos: {a.insumos.map((i) => `${i.nombre} ${i.usado}/${i.planificado} ${i.unidad}`).join(" · ")}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </Seccion>
      <Seccion titulo={`Sanidad: afectaciones detectadas en el periodo${d.sanidad.disponible ? ` (${d.sanidad.afectaciones.length})` : ""}`}>
        <div className="p-4">
          <ListaAfectaciones datos={d.sanidad} vacio="Sanidad no registró afectaciones en este lote durante el periodo." />
        </div>
      </Seccion>
      <Seccion titulo="Condiciones ambientales por semana">
        <TablaAmbiente d={d} />
      </Seccion>
      {d.tareas_sueltas.length > 0 && (
        <Seccion titulo="Tareas anteriores al calendario">
          <table className={claseTabla}>
            <thead className={claseCabecera}>
              <tr>
                <th className="px-4 py-2.5">Fecha</th>
                <th className="px-3 py-2.5">Tipo</th>
                <th className="px-3 py-2.5">Responsable</th>
                <th className="px-3 py-2.5">Situación</th>
              </tr>
            </thead>
            <tbody>
              {d.tareas_sueltas.map((t) => (
                <tr key={t.id} className={claseFila}>
                  <td className="px-4 py-2.5 tabular-nums">{fechaCorta(t.fecha_fin ?? t.fecha_inicio ?? "", true)}</td>
                  <td className="px-3 py-2.5">
                    <span className="flex items-center gap-2"><PuntoColor color={t.color} /> {t.tipo}</span>
                  </td>
                  <td className="px-3 py-2.5">{t.responsable}</td>
                  <td className="px-3 py-2.5"><InsigniaSituacion situacion={t.situacion} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
      )}
      {d.resumen.sin_fecha > 0 && <p className="text-xs text-muted-foreground">{NOTA_SIN_FECHA}</p>}
    </div>
  );
}

/**
 * Temperatura y humedad del suelo por semana (sensores de Monitoreo ambiental),
 * junto a los riegos planificados esa semana: sirve para ver si se regó cuando
 * la humedad estaba baja.
 */
function TablaAmbiente({ d }: { d: ReporteLote }) {
  const { disponible, semanas } = d.ambiente;
  if (semanas.length === 0) {
    return (
      <p className="px-4 py-6 text-center text-xs text-muted-foreground">
        {disponible
          ? "Los sensores de este lote no tienen lecturas en el periodo."
          : "El módulo de Monitoreo ambiental aún no tiene datos en la base."}
      </p>
    );
  }
  const lunes = [...new Set(semanas.map((s) => s.semana))].sort().reverse();
  const de = (semana: string, tipo: "TEMPERATURA" | "HUMEDAD") =>
    semanas.find((s) => s.semana === semana && s.tipo === tipo);
  const celda = (s: SemanaAmbiente | undefined) =>
    s ? (
      <span className="tabular-nums">
        <span className="font-semibold">{valorConUnidad(s.promedio, s.unidad)}</span>
        <span className="text-muted-foreground">
          {" "}
          ({valorConUnidad(s.minimo, s.unidad)} – {valorConUnidad(s.maximo, s.unidad)})
        </span>
      </span>
    ) : (
      <span className="text-muted-foreground">—</span>
    );
  const riegos = (semana: string) =>
    d.actividades.filter(
      (a) =>
        a.estado === "ACTIVA" &&
        a.tipo.toLowerCase() === "riego" &&
        a.fecha >= semana &&
        a.fecha <= sumarDias(semana, 6),
    ).length;
  return (
    <>
      <table className={claseTabla}>
        <thead className={claseCabecera}>
          <tr>
            <th className="px-4 py-2.5">Semana</th>
            <th className="px-3 py-2.5">Temperatura promedio (mín – máx)</th>
            <th className="px-3 py-2.5">Humedad del suelo promedio (mín – máx)</th>
            <th className="px-3 py-2.5">Fuera de rango</th>
            <th className="px-3 py-2.5">Riegos planificados</th>
          </tr>
        </thead>
        <tbody>
          {lunes.map((s) => {
            const t = de(s, "TEMPERATURA");
            const h = de(s, "HUMEDAD");
            const fuera = (t?.fuera_rango ?? 0) + (h?.fuera_rango ?? 0);
            const total = (t?.lecturas ?? 0) + (h?.lecturas ?? 0);
            return (
              <tr key={s} className={claseFila}>
                <td className="px-4 py-2.5 tabular-nums">desde {fechaCorta(s, true)}</td>
                <td className="px-3 py-2.5">{celda(t)}</td>
                <td className="px-3 py-2.5">{celda(h)}</td>
                <td className={cn("px-3 py-2.5 tabular-nums", fuera > 0 && "font-bold text-destructive")}>
                  {fuera} de {total}
                </td>
                <td className="px-3 py-2.5 tabular-nums">{riegos(s)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="px-4 py-2 text-[11px] text-muted-foreground">
        Lecturas de los sensores que hoy están en el lote. «Fuera de rango» cuenta las lecturas bajo el mínimo o sobre el
        máximo de su sensor.
      </p>
    </>
  );
}

const csvLote = (d: ReporteLote) => {
  type Fila = ReporteLote["actividades"][number];
  const columnas: ColumnaCsv<Fila>[] = [
    { titulo: "Fecha", valor: (f) => f.fecha },
    { titulo: "Actividad", valor: (f) => f.titulo },
    { titulo: "Tipo", valor: (f) => f.tipo },
    { titulo: "Prioridad", valor: (f) => f.prioridad },
    { titulo: "Estado", valor: (f) => f.estado },
    { titulo: "Recomendación", valor: (f) => f.recomendacion },
    {
      titulo: "Estudiantes",
      valor: (f) => f.asignados.map((x) => `${x.nombre} (${SITUACION[x.situacion].texto})`).join(", "),
    },
    {
      titulo: "Insumos (usado/planificado)",
      valor: (f) => f.insumos.map((i) => `${i.nombre} ${i.usado}/${i.planificado} ${i.unidad}`).join(", "),
    },
  ];
  return { columnas, filas: d.actividades };
};

// ------------------------------------------------------------------ 4. estudiantes

function VistaEstudiantes({ d }: { d: ReporteEstudiantes }) {
  if (!d.length)
    return (
      <Vacio
        icono={<GraduationCap size={22} />}
        titulo="No hay estudiantes en el alcance"
        texto="Se muestran los estudiantes de tus cursos (o del curso elegido)."
      />
    );
  const conTareas = d.filter((e) => e.total > 0);
  const conVencidas = d.filter((e) => e.vencidas > 0);
  const promedio = (() => {
    const vals = d.map((e) => e.cumplimiento).filter((v): v is number => v !== null);
    return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
  })();
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tarjeta titulo="Estudiantes" valor={d.length} detalle={`${conTareas.length} con tareas en el periodo`} />
        <Tarjeta titulo="Cumplimiento promedio" valor={pct(promedio)} />
        <Tarjeta titulo="Con tareas vencidas" valor={conVencidas.length} />
        <Tarjeta
          titulo="Tareas terminadas"
          valor={d.reduce((s, e) => s + e.terminadas, 0)}
          detalle={`${d.reduce((s, e) => s + e.validadas, 0)} con el resultado validado`}
        />
      </div>
      <Seccion titulo="Desempeño por estudiante">
        <TablaConteo
          filas={d}
          primera="Estudiante"
          celda={(e) => `${e.apellidos} ${e.nombres}`}
          otras={[{ titulo: "Cédula", valor: (e) => e.cedula }]}
        />
      </Seccion>
      {d.some((e) => e.sin_fecha > 0) && <p className="text-xs text-muted-foreground">{NOTA_SIN_FECHA}</p>}
    </div>
  );
}

const csvEstudiantes = (d: ReporteEstudiantes) => {
  type Fila = ReporteEstudiantes[number];
  return {
    columnas: [
      { titulo: "Apellidos", valor: (f: Fila) => f.apellidos },
      { titulo: "Nombres", valor: (f: Fila) => f.nombres },
      { titulo: "Cédula", valor: (f: Fila) => f.cedula },
      { titulo: "Carrera", valor: (f: Fila) => f.carrera },
      ...(COLUMNAS_CONTEO as ColumnaCsv<Fila>[]),
    ],
    filas: d,
  };
};

// ------------------------------------------------------------------ 5. recomendaciones

function VistaRecomendaciones({ d }: { d: ReporteRecomendaciones }) {
  const usadas = d.filter((r) => r.planificadas > 0);
  const sinValidar = d.filter((r) => !r.fuente || r.fuente.toLowerCase().includes("pendiente"));
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tarjeta titulo="Reglas activas" valor={d.filter((r) => r.activo).length} detalle={`de ${d.length} registradas`} />
        <Tarjeta titulo="Reglas planificadas" valor={usadas.length} detalle="Generaron al menos una actividad" />
        <Tarjeta titulo="Sugerencias descartadas" valor={d.reduce((s, r) => s + r.descartadas, 0)} />
        <Tarjeta titulo="Sin validar" valor={sinValidar.length} detalle="Sin fuente técnica o pendientes de revisión" />
      </div>
      <Seccion titulo="Uso de cada regla">
        <div className="custom-scrollbar overflow-x-auto">
          <table className={claseTabla}>
            <thead className={claseCabecera}>
              <tr>
                <th className="px-4 py-2.5">Regla</th>
                <th className="px-3 py-2.5">Prioridad</th>
                <th className="px-3 py-2.5 text-right">Planificadas</th>
                <th className="px-3 py-2.5 text-right">Canceladas</th>
                <th className="px-3 py-2.5 text-right">Descartadas</th>
                <th className="px-3 py-2.5">Motivos de descarte</th>
              </tr>
            </thead>
            <tbody>
              {d.map((r) => (
                <tr key={r.id} className={cn(claseFila, !r.activo && "opacity-60")}>
                  <td className="px-4 py-2.5">
                    <p className="flex items-center gap-2 font-semibold text-foreground">
                      <PuntoColor color={r.color} /> {r.titulo}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {r.tipo}
                      {!r.activo && " · inactiva"}
                    </p>
                  </td>
                  <td className="px-3 py-2.5"><PrioridadBadge prioridad={r.prioridad} /></td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{r.planificadas}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{r.canceladas}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{r.descartadas}</td>
                  <td className="max-w-xs px-3 py-2.5 text-xs text-muted-foreground">
                    {r.motivos.length ? r.motivos.join(" · ") : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Seccion>
    </div>
  );
}

const csvRecomendaciones = (d: ReporteRecomendaciones) => {
  type Fila = ReporteRecomendaciones[number];
  const columnas: ColumnaCsv<Fila>[] = [
    { titulo: "Regla", valor: (f) => f.titulo },
    { titulo: "Tipo", valor: (f) => f.tipo },
    { titulo: "Prioridad", valor: (f) => f.prioridad },
    { titulo: "Activa", valor: (f) => f.activo },
    { titulo: "Planificadas", valor: (f) => f.planificadas },
    { titulo: "Canceladas", valor: (f) => f.canceladas },
    { titulo: "Descartadas", valor: (f) => f.descartadas },
    { titulo: "Motivos de descarte", valor: (f) => f.motivos.join(" | ") },
    { titulo: "Fuente", valor: (f) => f.fuente },
  ];
  return { columnas, filas: d };
};

// ------------------------------------------------------------------ pantalla

// ------------------------------------------------------------------ historial (HU02)

const ESTADO_REGISTRO: Record<string, { texto: string; clase: string }> = {
  REGISTRADO: { texto: "Por revisar", clase: "bg-warning/15 text-warning-foreground dark:text-warning" },
  VALIDADO: { texto: "Validado", clase: "bg-success/20 text-primary" },
  ANULADO: { texto: "Anulado", clase: "bg-muted text-muted-foreground line-through" },
};

/** Resumen del registro de una tarea: «3 plantas · 2 validados, 1 por revisar». */
function resumenRegistros(r: FilaHistorial["registros"]) {
  if (!r.length) return "Sin registro";
  const n = (e: string) => r.filter((x) => x.estado === e).length;
  const partes = [
    n("VALIDADO") && `${n("VALIDADO")} validado${n("VALIDADO") > 1 ? "s" : ""}`,
    n("REGISTRADO") && `${n("REGISTRADO")} por revisar`,
    n("ANULADO") && `${n("ANULADO")} anulado${n("ANULADO") > 1 ? "s" : ""}`,
  ].filter(Boolean);
  const plantas = r.filter((x) => x.planta).length;
  return `${plantas ? `${plantas} planta${plantas > 1 ? "s" : ""}` : "Todo el lote"} · ${partes.join(", ")}`;
}

function VistaHistorial({ d }: { d: ReporteHistorial }) {
  const [abierta, setAbierta] = useState<number | null>(null);
  if (!d.filas.length)
    return (
      <Vacio
        icono={<History size={22} />}
        titulo="Sin actividades"
        texto="No hay tareas con estos filtros. Prueba con otro periodo, lote o tipo."
      />
    );
  return (
    <Seccion titulo={`${d.filas.length}${d.limitado ? "+" : ""} tareas`}>
      {d.limitado && (
        <p className="border-b border-border bg-warning/10 px-4 py-2 text-xs text-foreground">
          Se muestran las 500 más recientes. Acota el periodo o el lote para ver el resto.
        </p>
      )}
      <div className="custom-scrollbar overflow-x-auto">
        <table className={claseTabla}>
          <thead className={claseCabecera}>
            <tr>
              <th className="px-4 py-2">Fecha</th>
              <th className="px-4 py-2">Actividad</th>
              <th className="px-4 py-2">Lote</th>
              <th className="px-4 py-2">Responsable</th>
              <th className="px-4 py-2">Situación</th>
              <th className="px-4 py-2">Registro asociado</th>
            </tr>
          </thead>
          <tbody>
            {d.filas.map((f) => (
              <Fragment key={f.tarea_id}>
                <tr className={claseFila}>
                  <td className="px-4 py-2 whitespace-nowrap tabular-nums">{fechaCorta(f.fecha, true)}</td>
                  <td className="px-4 py-2">
                    <p className="flex items-center gap-1.5 font-semibold text-foreground">
                      <PuntoColor color={f.color} />
                      <MarcaPrioridad prioridad={f.prioridad} />
                      {f.actividad}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {f.tipo}
                      {f.app_registro === "SANIDAD" ? " · app de Sanidad" : ""}
                    </p>
                  </td>
                  <td className="px-4 py-2">{f.lote}</td>
                  <td className="px-4 py-2">{f.responsable}</td>
                  <td className="px-4 py-2">
                    <InsigniaSituacion situacion={f.situacion} />
                    {f.finalizada && (
                      <p className="mt-0.5 text-[11px] text-muted-foreground">Terminó {fechaCorta(f.finalizada)}</p>
                    )}
                  </td>
                  <td className="px-4 py-2">
                    {f.registros.length ? (
                      <button
                        type="button"
                        onClick={() => setAbierta(abierta === f.tarea_id ? null : f.tarea_id)}
                        className="flex items-center gap-1 text-left text-xs font-semibold text-primary hover:underline print:no-underline"
                        aria-expanded={abierta === f.tarea_id}
                      >
                        <ChevronDown
                          size={14}
                          className={cn("shrink-0 transition-transform print:hidden", abierta === f.tarea_id && "rotate-180")}
                        />
                        {resumenRegistros(f.registros)}
                      </button>
                    ) : (
                      <span className="text-xs text-muted-foreground">Sin registro</span>
                    )}
                  </td>
                </tr>
                {abierta === f.tarea_id && (
                  <tr className="border-b border-border/70 bg-muted/30">
                    <td colSpan={6} className="px-4 py-3">
                      <ul className="space-y-1.5">
                        {f.registros.map((r) => (
                          <li key={r.id} className="flex flex-wrap items-center gap-2 text-xs">
                            <span className={`rounded-md px-2 py-0.5 font-bold ${ESTADO_REGISTRO[r.estado].clase}`}>
                              {ESTADO_REGISTRO[r.estado].texto}
                            </span>
                            <b className="text-foreground">{r.planta ?? "Todo el lote"}</b>
                            {r.fecha && <span className="text-muted-foreground">{fechaCorta(r.fecha, true)}</span>}
                            {r.descripcion && <span className="text-foreground">{r.descripcion}</span>}
                            {r.motivo_anulacion && (
                              <span className="text-destructive">Motivo: {r.motivo_anulacion}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        Para validar o anular, entra a Resultados.
                      </p>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </Seccion>
  );
}

const csvHistorial = (d: ReporteHistorial) => ({
  columnas: [
    { titulo: "Fecha", valor: (f) => f.fecha },
    { titulo: "Actividad", valor: (f) => f.actividad },
    { titulo: "Tipo", valor: (f) => f.tipo },
    { titulo: "Lote", valor: (f) => f.lote },
    { titulo: "Responsable", valor: (f) => f.responsable },
    { titulo: "Situación", valor: (f) => SITUACION[f.situacion].texto },
    { titulo: "Terminada", valor: (f) => f.finalizada ?? "" },
    { titulo: "Registro asociado", valor: (f) => resumenRegistros(f.registros) },
    { titulo: "Observación", valor: (f) => f.observacion ?? "" },
  ] as ColumnaCsv<FilaHistorial>[],
  filas: d.filas,
});

// ------------------------------------------------------------------ página

/** Carga y muestra la pestaña elegida con los filtros actuales. */
function Contenido({ pestana, filtro, nombreArchivo }: { pestana: Pestana; filtro: FiltroReporte; nombreArchivo: string }) {
  const { datos, error, cargando, recargar } = useCarga(
    () => agro.reportes[pestana](filtro) as Promise<unknown>,
    [pestana, filtro.desde, filtro.hasta, filtro.lote_id, filtro.curso_id, filtro.tipo_tarea_id, filtro.busqueda],
  );
  if (error) return <ErrorCarga mensaje={error} onReintentar={recargar} />;
  if (!datos || cargando) return <Cargando texto="Calculando el reporte…" />;

  const exportar = () => {
    const x =
      pestana === "cumplimiento"
        ? csvCumplimiento(datos as ReporteCumplimiento)
        : pestana === "insumos"
          ? csvInsumos(datos as ReporteInsumos)
          : pestana === "lote"
            ? csvLote(datos as ReporteLote)
            : pestana === "historial"
              ? csvHistorial(datos as ReporteHistorial)
              : pestana === "estudiantes"
                ? csvEstudiantes(datos as ReporteEstudiantes)
                : csvRecomendaciones(datos as ReporteRecomendaciones);
    descargarCsv(nombreArchivo, x.columnas as ColumnaCsv<unknown>[], x.filas as unknown[]);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2 print:hidden">
        <button type="button" onClick={exportar} className={cn(claseBotonSecundario, "h-9")}>
          <Download size={15} /> CSV (Excel)
        </button>
        <button type="button" onClick={() => window.print()} className={cn(claseBotonSecundario, "h-9")}>
          <Printer size={15} /> Imprimir / PDF
        </button>
      </div>
      {pestana === "cumplimiento" && <VistaCumplimiento d={datos as ReporteCumplimiento} />}
      {pestana === "insumos" && <VistaInsumos d={datos as ReporteInsumos} />}
      {pestana === "lote" && <VistaLote d={datos as ReporteLote} />}
      {pestana === "historial" && <VistaHistorial d={datos as ReporteHistorial} />}
      {pestana === "estudiantes" && <VistaEstudiantes d={datos as ReporteEstudiantes} />}
      {pestana === "recomendaciones" && <VistaRecomendaciones d={datos as ReporteRecomendaciones} />}
    </div>
  );
}

/** Pestaña y filtros iniciales desde la URL (?reporte=historial&periodo=…&lote=3&tipo=…&q=…). */
function inicialDeUrl(): { pestana: Pestana; filtros: Partial<EstadoFiltros>; q: string } {
  if (typeof window === "undefined") return { pestana: "cumplimiento", filtros: {}, q: "" };
  const p = new URLSearchParams(window.location.search);
  const pestana = PESTANAS.find((x) => x.id === p.get("reporte"))?.id ?? "cumplimiento";
  return { pestana, filtros: filtrosDeUrl(p), q: (p.get("q") ?? "").slice(0, 100) };
}

export function Reportes() {
  const catalogos = useCarga(agro.catalogos);
  const [inicial] = useState(inicialDeUrl);
  const [pestana, setPestana] = useState<Pestana>(inicial.pestana);
  const filtros = useFiltros(inicial.filtros);
  const [texto, setTexto] = useState(inicial.q);
  const busqueda = useDebounce(texto.trim(), 400);

  if (catalogos.error) return <ErrorCarga mensaje={catalogos.error} onReintentar={catalogos.recargar} />;
  if (!catalogos.datos) return <Cargando />;
  const cat = catalogos.datos;

  const actual = PESTANAS.find((p) => p.id === pestana)!;
  const { desde, hasta, estado } = filtros;
  const filtro: FiltroReporte = {
    desde,
    hasta,
    lote_id: estado.loteId || undefined,
    curso_id: actual.usaCurso ? estado.cursoId || undefined : undefined,
    tipo_tarea_id: actual.usaTipo ? estado.tipoId || undefined : undefined,
    busqueda: pestana === "historial" && busqueda.length >= 2 ? busqueda : undefined,
  };
  const lote = cat.lotes.find((l) => l.id === estado.loteId);
  const subtitulo = [
    resumenFiltros(filtros, { ...cat, tipos: actual.usaTipo ? cat.tipos : [] }, actual.usaCurso),
    filtro.busqueda && `«${filtro.busqueda}»`,
  ]
    .filter(Boolean)
    .join(" · ");
  const nombreArchivo = `reporte-${pestana}-${desde}-a-${hasta}${lote ? `-${lote.codigo_lote}` : ""}`;

  return (
    <div className="space-y-4">
      {/* Pestañas */}
      <div className="custom-scrollbar flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 print:hidden" role="tablist">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={pestana === p.id}
            onClick={() => setPestana(p.id)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors",
              pestana === p.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {p.icono} {p.texto}
          </button>
        ))}
      </div>

      {/* Filtros (los mismos del panel de inicio) */}
      <BarraFiltros
        filtros={filtros}
        catalogos={cat}
        conTipo={actual.usaTipo}
        conCurso={actual.usaCurso}
        loteObligatorio={pestana === "lote"}
        textoCurso={pestana === "estudiantes" ? "Todos mis cursos" : "Todos los cursos"}
      >
        {pestana === "historial" && (
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              className={cn(claseControl, "h-9 w-56 pl-8")}
              placeholder="Buscar estudiante, planta…"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              aria-label="Buscar en el historial"
              maxLength={100}
            />
          </div>
        )}
      </BarraFiltros>

      {/* Encabezado que solo sale al imprimir */}
      <div className="hidden print:block">
        <p className="text-xs text-muted-foreground">Sistema Guanábana · Gestión agronómica</p>
        <h2 className="text-xl font-black">Reporte de {actual.texto.toLowerCase()}</h2>
        <p className="text-sm">{subtitulo}</p>
      </div>
      <p className="text-sm font-semibold text-muted-foreground print:hidden">{subtitulo}</p>

      {!filtros.rangoValido ? (
        <Vacio icono={<BookOpenCheck size={22} />} titulo="Rango de fechas inválido" texto="La fecha inicial debe ser anterior a la final." />
      ) : pestana === "lote" && !estado.loteId ? (
        <Vacio
          icono={<MapIcon size={22} />}
          titulo="Elige un lote"
          texto="La hoja de vida muestra todo lo que se le hizo a un lote en el periodo."
        />
      ) : (
        <Contenido key={pestana} pestana={pestana} filtro={filtro} nombreArchivo={nombreArchivo} />
      )}
    </div>
  );
}

/** Valor que solo cambia cuando dejan de escribir (para no consultar en cada tecla). */
function useDebounce<T>(valor: T, ms: number) {
  const [v, setV] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setV(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return v;
}
