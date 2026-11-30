"use client";

import { useState } from "react";
import { Cpu, Download, RefreshCw, WifiOff } from "lucide-react";
import { agro, DatosSensores, LecturaSensor, SensorLote, VariableAmbiental } from "@/services/agronomia";
import { descargarCsv } from "@/lib/csv";
import { cn } from "@/lib/utils";
import { ESTILO_ESTADO, ICONO_VARIABLE, NOMBRE, TEXTO_ESTADO, TarjetaSensor, haceHoras, valorConUnidad } from "./condiciones";
import { Cargando, ErrorCarga, Vacio, claseBotonSecundario, claseControl, useCarga, plural } from "./ui";

const PERIODOS = [
  { dias: 1, texto: "Hoy" },
  { dias: 7, texto: "Últimos 7 días" },
  { dias: 30, texto: "Últimos 30 días" },
  { dias: 90, texto: "Últimos 90 días" },
];

const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString("es-EC", {
    timeZone: "America/Guayaquil",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function Resumen({ d }: { d: DatosSensores }) {
  const fuera = d.sensores.filter((s) => s.estado === "BAJO" || s.estado === "ALTO").length;
  const sinSync = d.sensores.filter((s) => !s.reciente).length;
  const dispositivos = new Set(d.sensores.map((s) => s.dispositivo_id)).size;
  const tarjetas = [
    { titulo: "Dispositivos activos", valor: dispositivos, detalle: d.dispositivos_inactivos ? `${plural(d.dispositivos_inactivos, "apagado", "apagados")}, no se muestran` : "Estaciones con sensores" },
    { titulo: "Sensores", valor: d.sensores.length, detalle: [...new Set(d.sensores.map((s) => NOMBRE[s.tipo] ?? s.tipo))].join(", ") || "—" },
    { titulo: "Fuera de rango", valor: fuera, detalle: "Según su última lectura", tono: fuera ? "text-destructive" : "" },
    { titulo: "Sin datos recientes", valor: sinSync, detalle: `Más de ${d.dias_reciente} días sin sincronizar`, tono: sinSync ? "text-warning-foreground dark:text-warning" : "" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tarjetas.map((t) => (
        <div key={t.titulo} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-bold text-muted-foreground">{t.titulo}</p>
          <p className={cn("mt-1 text-2xl font-black tracking-tight text-foreground tabular-nums", t.tono)}>{t.valor}</p>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{t.detalle}</p>
        </div>
      ))}
    </div>
  );
}

/** Sensores agrupados por lote y dispositivo. */
function PorLote({ d }: { d: DatosSensores }) {
  const grupos = new Map<string, SensorLote[]>();
  for (const s of d.sensores) {
    const clave = `${s.lote} · ${s.dispositivo}`;
    grupos.set(clave, [...(grupos.get(clave) ?? []), s]);
  }
  return (
    <div className="space-y-6">
      {[...grupos.entries()].map(([titulo, sensores]) => {
        const ultima = Math.min(...sensores.map((s) => s.horas ?? Infinity));
        return (
          <section key={titulo} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-black text-foreground">
                <Cpu size={16} className="text-primary" /> {titulo}
              </h2>
              <span className="text-xs text-muted-foreground">
                {Number.isFinite(ultima) ? `Última sincronización ${haceHoras(ultima)}` : "Sin lecturas todavía"}
              </span>
            </header>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {sensores.map((s) => (
                <TarjetaSensor key={s.id} sensor={s} dias={d.dias} reciente={d.dias_reciente} />
              ))}
            </div>
          </section>
        );
      })}
      <p className="text-[11px] text-muted-foreground">
        Punto = promedio del día; línea = mínimo y máximo; franja verde = rango aceptable del sensor.
      </p>
    </div>
  );
}

function TablaLecturas({ lecturas, variable }: { lecturas: LecturaSensor[]; variable: VariableAmbiental | "" }) {
  const filas = variable ? lecturas.filter((l) => l.tipo === variable) : lecturas;
  const exportar = () =>
    descargarCsv(
      `lecturas-sensores-${new Date().toISOString().slice(0, 10)}`,
      [
        { titulo: "Fecha y hora", valor: (l) => fechaHora(l.fecha) },
        { titulo: "Lote", valor: (l) => l.lote },
        { titulo: "Dispositivo", valor: (l) => l.dispositivo },
        { titulo: "Variable", valor: (l) => NOMBRE[l.tipo] ?? l.tipo },
        { titulo: "Valor", valor: (l) => l.valor },
        { titulo: "Unidad", valor: (l) => l.unidad },
        { titulo: "Mínimo", valor: (l) => l.umbral_min },
        { titulo: "Máximo", valor: (l) => l.umbral_max },
        { titulo: "Estado", valor: (l) => TEXTO_ESTADO[l.estado] },
      ],
      filas,
    );
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <h2 className="text-sm font-black text-foreground">Últimas lecturas</h2>
          <p className="text-xs text-muted-foreground">
            {plural(filas.length, "lectura", "lecturas")}{lecturas.length >= 200 ? " · se muestran las 200 más recientes del periodo" : ""}
          </p>
        </div>
        <button type="button" onClick={exportar} disabled={!filas.length} className={cn(claseBotonSecundario, "h-9")}>
          <Download size={15} /> CSV (Excel)
        </button>
      </header>
      {filas.length === 0 ? (
        <p className="px-4 py-8 text-center text-xs text-muted-foreground">No hay lecturas en este periodo.</p>
      ) : (
        <div className="custom-scrollbar max-h-[480px] overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 border-b border-border bg-muted text-[11px] font-bold text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-2">Fecha y hora</th>
                <th className="px-4 py-2">Lote · dispositivo</th>
                <th className="px-4 py-2">Variable</th>
                <th className="px-4 py-2 text-right">Valor</th>
                <th className="px-4 py-2">Estado</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((l) => {
                const Icono = ICONO_VARIABLE[l.tipo];
                return (
                  <tr key={l.id} className="border-b border-border/70 last:border-0">
                    <td className="px-4 py-2 whitespace-nowrap tabular-nums">{fechaHora(l.fecha)}</td>
                    <td className="px-4 py-2">
                      {l.lote} <span className="text-xs text-muted-foreground">· {l.dispositivo}</span>
                    </td>
                    <td className="px-4 py-2">
                      <span className="flex items-center gap-1.5">
                        {Icono && <Icono size={13} className="text-muted-foreground" />}
                        {NOMBRE[l.tipo] ?? l.tipo}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right font-semibold tabular-nums">{valorConUnidad(l.valor, l.unidad)}</td>
                    <td className="px-4 py-2">
                      <span className={cn("rounded-md px-2 py-0.5 text-[11px] font-bold", ESTILO_ESTADO[l.estado])}>
                        {TEXTO_ESTADO[l.estado]}
                      </span>
                    </td>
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

/**
 * Datos de los sensores de Monitoreo ambiental (solo lectura). Las lecturas
 * llegan cuando la app del celular sincroniza: no es en vivo.
 */
export function Sensores() {
  const [dias, setDias] = useState(7);
  const [loteId, setLoteId] = useState<number | "">("");
  const [variable, setVariable] = useState<VariableAmbiental | "">("");
  const { datos, error, cargando, recargar } = useCarga(() => agro.sensores(dias, loteId || undefined), [dias, loteId]);
  // Lotes con sensores: se toman de la primera carga sin filtro de lote.
  const [lotes, setLotes] = useState<{ id: number; nombre: string }[]>([]);
  if (datos && !loteId && lotes.length === 0 && datos.sensores.length) {
    const vistos = new Map(datos.sensores.map((s) => [s.lote_id, s.lote]));
    setLotes([...vistos.entries()].map(([id, nombre]) => ({ id, nombre })));
  }

  const control = cn(claseControl, "h-9 w-auto");
  const filtrados = datos && variable ? { ...datos, sensores: datos.sensores.filter((s) => s.tipo === variable) } : datos;
  const variables = [...new Set(datos?.sensores.map((s) => s.tipo) ?? [])];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select className={control} value={dias} onChange={(e) => setDias(Number(e.target.value))} aria-label="Periodo">
          {PERIODOS.map((p) => (
            <option key={p.dias} value={p.dias}>
              {p.texto}
            </option>
          ))}
        </select>
        <select
          className={control}
          value={loteId}
          onChange={(e) => setLoteId(e.target.value ? Number(e.target.value) : "")}
          aria-label="Lote"
        >
          <option value="">Todos los lotes</option>
          {lotes.map((l) => (
            <option key={l.id} value={l.id}>
              {l.nombre}
            </option>
          ))}
        </select>
        <select
          className={control}
          value={variable}
          onChange={(e) => setVariable(e.target.value as VariableAmbiental | "")}
          aria-label="Variable"
        >
          <option value="">Todas las variables</option>
          {variables.map((v) => (
            <option key={v} value={v}>
              {NOMBRE[v] ?? v}
            </option>
          ))}
        </select>
        <button type="button" onClick={recargar} className={cn(claseBotonSecundario, "h-9")} disabled={cargando}>
          <RefreshCw size={15} className={cn(cargando && "animate-spin")} /> Actualizar
        </button>
      </div>
      <p className="text-xs text-muted-foreground">
        No es en vivo: los datos llegan cuando la app de Monitoreo ambiental los sincroniza. Los rangos y los
        dispositivos se configuran en ese módulo.
      </p>

      {error ? (
        <ErrorCarga mensaje={error} onReintentar={recargar} />
      ) : !filtrados ? (
        <Cargando texto="Leyendo los sensores…" />
      ) : filtrados.sensores.length === 0 ? (
        <Vacio
          icono={<WifiOff size={22} />}
          titulo={filtrados.disponible ? "Sin sensores" : "Monitoreo ambiental sin datos"}
          texto={
            filtrados.disponible
              ? "No hay sensores activos con estos filtros."
              : "Las tablas del módulo de Monitoreo ambiental aún no existen en la base."
          }
        />
      ) : (
        <>
          <Resumen d={filtrados} />
          <PorLote d={filtrados} />
          <TablaLecturas lecturas={filtrados.lecturas} variable={variable} />
        </>
      )}
    </div>
  );
}
