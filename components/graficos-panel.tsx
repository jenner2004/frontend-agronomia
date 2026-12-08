"use client";

import type { Panel } from "@/services/agronomia";
import { fechaCorta } from "@/lib/fechas";
import { BarraSituaciones } from "./reportes";
import { colorTipo } from "./ui";

type Graficos = Panel["graficos"];

function Tarjeta({ titulo, detalle, children }: { titulo: string; detalle?: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-border bg-card shadow-sm">
      <header className="border-b border-border px-5 py-3">
        <h3 className="text-sm font-black text-foreground">{titulo}</h3>
        {detalle && <p className="text-xs text-muted-foreground">{detalle}</p>}
      </header>
      {children}
    </section>
  );
}

const Nada = ({ texto }: { texto: string }) => (
  <p className="px-5 py-8 text-center text-xs text-muted-foreground">{texto}</p>
);

/** Barras por semana: tareas que vencían esa semana (claras) y las terminadas (oscuras). */
function Tendencia({ datos }: { datos: Graficos["tendencia"] }) {
  const max = Math.max(1, ...datos.map((d) => d.programadas));
  if (!datos.some((d) => d.programadas)) return <Nada texto="No hay tareas con fecha en este periodo." />;
  return (
    <div className="px-5 py-4">
      <div className="custom-scrollbar flex h-40 items-end gap-1.5 overflow-x-auto pb-1">
        {datos.map((d) => (
          <div key={d.semana} className="flex min-w-7 flex-1 flex-col items-center gap-1">
            <span className="text-[10px] font-bold text-foreground tabular-nums">
              {d.programadas ? `${d.terminadas}/${d.programadas}` : ""}
            </span>
            <div
              className="relative flex w-full items-end overflow-hidden rounded-md bg-primary/20"
              style={{ height: `${Math.max(4, (d.programadas / max) * 104)}px` }}
              title={`Semana del ${fechaCorta(d.semana)}: ${d.programadas} programadas, ${d.terminadas} terminadas (${d.a_tiempo} a tiempo)`}
            >
              <div
                className="w-full rounded-md bg-primary transition-[height] duration-700"
                style={{ height: d.programadas ? `${(d.terminadas / d.programadas) * 100}%` : 0 }}
              />
            </div>
            <span className="text-[10px] whitespace-nowrap text-muted-foreground">{fechaCorta(d.semana)}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-primary" /> Terminadas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-primary/20" /> Programadas
        </span>
      </div>
    </div>
  );
}

/** Barra horizontal por grupo: total de tareas y la parte terminada. */
function BarrasGrupo({
  filas,
}: {
  filas: { clave: string | number; nombre: string; color?: string | null; total: number; terminadas: number; cumplimiento: number | null }[];
}) {
  const max = Math.max(1, ...filas.map((f) => f.total));
  if (!filas.length) return <Nada texto="Sin tareas en este periodo." />;
  return (
    <ul className="custom-scrollbar max-h-72 space-y-2.5 overflow-y-auto px-5 py-4">
      {filas.map((f) => (
        <li key={f.clave} className="text-xs">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 font-semibold text-foreground">
              {f.color !== undefined && (
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: colorTipo(f.color) }} />
              )}
              <span className="truncate">{f.nombre}</span>
            </span>
            <span className="shrink-0 text-muted-foreground tabular-nums">
              {f.terminadas}/{f.total}
              {f.cumplimiento !== null && <b className="ml-1.5 text-foreground">{f.cumplimiento} %</b>}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted" style={{ width: `${Math.max(8, (f.total / max) * 100)}%` }}>
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${f.total ? (f.terminadas / f.total) * 100 : 0}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Resultados devueltos por los estudiantes según su revisión. */
function Revision({ r }: { r: Graficos["registros"] }) {
  const total = r.por_revisar + r.validados + r.anulados;
  if (!total) return <Nada texto="Ningún estudiante devolvió resultados en este periodo." />;
  const partes = [
    { texto: "Validados", n: r.validados, clase: "bg-primary" },
    { texto: "Por revisar", n: r.por_revisar, clase: "bg-warning" },
    { texto: "Anulados", n: r.anulados, clase: "bg-muted-foreground/40" },
  ];
  return (
    <div className="space-y-3 px-5 py-4">
      <div className="flex h-3 overflow-hidden rounded-full bg-muted">
        {partes
          .filter((p) => p.n)
          .map((p) => (
            <div key={p.texto} className={p.clase} style={{ width: `${(p.n / total) * 100}%` }} title={`${p.texto}: ${p.n}`} />
          ))}
      </div>
      <ul className="grid grid-cols-3 gap-2 text-center">
        {partes.map((p) => (
          <li key={p.texto} className="rounded-xl bg-muted/40 px-2 py-2">
            <p className="text-lg font-black text-foreground tabular-nums">{p.n}</p>
            <p className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
              <span className={`h-2 w-2 rounded-full ${p.clase}`} /> {p.texto}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Gráficos del panel (HU03), con los filtros de la barra. */
export function GraficosPanel({ g, periodo }: { g: Graficos; periodo: string }) {
  const r = g.resumen;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Tarjeta
        titulo="Situación de las tareas"
        detalle={`${periodo} · ${r.total} tareas · cumplimiento ${r.cumplimiento ?? "—"}${r.cumplimiento !== null ? " %" : ""} · puntualidad ${r.puntualidad ?? "—"}${r.puntualidad !== null ? " %" : ""}`}
      >
        {r.total ? <BarraSituaciones c={r} /> : <Nada texto="Sin tareas en este periodo." />}
      </Tarjeta>
      <Tarjeta titulo="Avance por semana" detalle="Tareas que vencían cada semana y cuántas se terminaron">
        <Tendencia datos={g.tendencia} />
      </Tarjeta>
      <Tarjeta titulo="Por tipo de actividad" detalle="Terminadas sobre el total y su cumplimiento">
        <BarrasGrupo
          filas={g.por_tipo.map((t) => ({ ...t, clave: t.tipo, nombre: t.tipo }))}
        />
      </Tarjeta>
      <div className="grid min-w-0 gap-6">
        <Tarjeta titulo="Por lote">
          <BarrasGrupo filas={g.por_lote.map((l) => ({ clave: l.lote_id, nombre: l.lote, ...l }))} />
        </Tarjeta>
        <Tarjeta titulo="Revisión de resultados" detalle="Registros de las tareas del periodo filtrado">
          <Revision r={g.registros} />
        </Tarjeta>
      </div>
    </div>
  );
}
