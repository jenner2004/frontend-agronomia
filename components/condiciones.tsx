"use client";

import { Droplets, FlaskConical, Sun, Thermometer, WifiOff } from "lucide-react";
import { agro, EstadoLectura, SensorLote, VariableAmbiental } from "@/services/agronomia";
import { DIAS_CORTOS, diaSemana, hoy, sumarDias } from "@/lib/fechas";
import { cn } from "@/lib/utils";
import { Cargando, useCarga } from "./ui";

export const NOMBRE: Record<VariableAmbiental, string> = {
  TEMPERATURA: "Temperatura",
  HUMEDAD: "Humedad del suelo",
  PH: "pH del suelo",
  LUMINOSIDAD: "Luminosidad",
};

export const ICONO_VARIABLE: Record<VariableAmbiental, typeof Thermometer> = {
  TEMPERATURA: Thermometer,
  HUMEDAD: Droplets,
  PH: FlaskConical,
  LUMINOSIDAD: Sun,
};

export const TEXTO_ESTADO: Record<EstadoLectura, string> = {
  NORMAL: "En rango",
  BAJO: "Bajo el mínimo",
  ALTO: "Sobre el máximo",
  SIN_RANGO: "Sin rango definido",
  SIN_DATOS: "Sin lecturas",
};

export const ESTILO_ESTADO: Record<EstadoLectura, string> = {
  NORMAL: "bg-success/15 text-success",
  BAJO: "bg-destructive/15 text-destructive",
  ALTO: "bg-destructive/15 text-destructive",
  SIN_RANGO: "bg-muted text-muted-foreground",
  SIN_DATOS: "bg-muted text-muted-foreground",
};

/** 28,4 °C · 55 % */
export function valorConUnidad(v: number, unidad: string | null) {
  const n = v.toLocaleString("es-EC", { maximumFractionDigits: 1 });
  return unidad === "%" ? `${n} %` : unidad ? `${n} ${unidad}` : n;
}

/** «hace 3 h», «hace 2 d»: las lecturas llegan cuando la app sincroniza, no en vivo. */
export function haceHoras(horas: number) {
  if (horas < 1) return "hace menos de 1 h";
  if (horas < 48) return `hace ${Math.round(horas)} h`;
  return `hace ${Math.round(horas / 24)} d`;
}

/**
 * Promedio diario (punto) con el mínimo y el máximo del día (línea) sobre la
 * franja del rango aceptable del sensor. Un día sin lecturas queda vacío.
 */
function GraficoDias({ sensor, dias }: { sensor: SensorLote; dias: number }) {
  const W = 320;
  const H = 120;
  const izq = 30;
  const der = 8;
  const arriba = 8;
  const abajo = 20;
  const fechas = Array.from({ length: dias }, (_, i) => sumarDias(hoy(), i - dias + 1));
  const porDia = new Map(sensor.serie.map((d) => [d.dia, d]));
  const valores = [
    ...sensor.serie.flatMap((d) => [d.minimo, d.maximo]),
    ...(sensor.umbral_min !== null ? [sensor.umbral_min] : []),
    ...(sensor.umbral_max !== null ? [sensor.umbral_max] : []),
  ];
  if (sensor.serie.length === 0) {
    return <p className="py-6 text-center text-xs text-muted-foreground">Sin lecturas en los últimos {dias} días.</p>;
  }
  let lo = Math.min(...valores);
  let hi = Math.max(...valores);
  const margen = Math.max((hi - lo) * 0.1, 1);
  lo = Math.floor(lo - margen);
  hi = Math.ceil(hi + margen);
  const y = (v: number) => arriba + ((hi - v) / (hi - lo)) * (H - arriba - abajo);
  const paso = (W - izq - der) / dias;
  const x = (i: number) => izq + paso * (i + 0.5);
  const yMin = sensor.umbral_min !== null ? y(sensor.umbral_min) : null;
  const yMax = sensor.umbral_max !== null ? y(sensor.umbral_max) : null;
  const marcas = [lo, (lo + hi) / 2, hi];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`${NOMBRE[sensor.tipo] ?? sensor.tipo}: promedio, mínimo y máximo de cada día de los últimos ${dias} días`}
    >
      {/* Rango aceptable del sensor */}
      {(yMin !== null || yMax !== null) && (
        <rect
          x={izq}
          y={yMax ?? arriba}
          width={W - izq - der}
          height={(yMin ?? H - abajo) - (yMax ?? arriba)}
          className="fill-success/10"
        />
      )}
      {[yMin, yMax].map(
        (v, i) =>
          v !== null && (
            <line
              key={i}
              x1={izq}
              x2={W - der}
              y1={v}
              y2={v}
              strokeDasharray="3 3"
              className="stroke-success/60"
              strokeWidth={1}
            />
          ),
      )}
      {marcas.map((m) => (
        <text key={m} x={izq - 4} y={y(m) + 3} textAnchor="end" className="fill-muted-foreground text-[8px]">
          {Math.round(m)}
        </text>
      ))}
      {fechas.map((f, i) => {
        const d = porDia.get(f);
        const fuera =
          d &&
          ((sensor.umbral_min !== null && d.minimo < sensor.umbral_min) ||
            (sensor.umbral_max !== null && d.maximo > sensor.umbral_max));
        return (
          <g key={f}>
            {(dias <= 10 || i % Math.ceil(dias / 7) === 0 || i === dias - 1) && (
              <text x={x(i)} y={H - 6} textAnchor="middle" className="fill-muted-foreground text-[8px]">
                {f === hoy() ? "hoy" : dias <= 10 ? DIAS_CORTOS[diaSemana(f)] : `${Number(f.slice(8))}/${Number(f.slice(5, 7))}`}
              </text>
            )}
            {d && (
              <>
                <title>
                  {`${f}: promedio ${valorConUnidad(d.promedio, sensor.unidad)}, mínimo ${valorConUnidad(d.minimo, sensor.unidad)}, máximo ${valorConUnidad(d.maximo, sensor.unidad)} (${d.lecturas} lecturas)`}
                </title>
                <line
                  x1={x(i)}
                  x2={x(i)}
                  y1={y(d.maximo)}
                  y2={y(d.minimo)}
                  strokeWidth={2}
                  strokeLinecap="round"
                  className={fuera ? "stroke-destructive/50" : "stroke-primary/40"}
                />
                <circle cx={x(i)} cy={y(d.promedio)} r={3} className={fuera ? "fill-destructive" : "fill-primary"} />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function TarjetaSensor({ sensor, dias, reciente }: { sensor: SensorLote; dias: number; reciente: number }) {
  const Icono = ICONO_VARIABLE[sensor.tipo] ?? Thermometer;
  const rango =
    sensor.umbral_min !== null && sensor.umbral_max !== null
      ? `Rango ${valorConUnidad(sensor.umbral_min, sensor.unidad)} – ${valorConUnidad(sensor.umbral_max, sensor.unidad)}`
      : "Sin rango definido";
  return (
    <div className="rounded-xl border border-border p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
            <Icono size={13} /> {NOMBRE[sensor.tipo] ?? sensor.tipo}
          </p>
          <p className="mt-1 text-2xl font-black text-foreground tabular-nums">
            {sensor.valor !== null ? valorConUnidad(sensor.valor, sensor.unidad) : "—"}
          </p>
        </div>
        <span className={cn("shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold", ESTILO_ESTADO[sensor.estado])}>
          {TEXTO_ESTADO[sensor.estado]}
        </span>
      </div>
      <p className={cn("mt-1 text-[11px]", sensor.reciente ? "text-muted-foreground" : "font-bold text-warning")}>
        {sensor.horas !== null ? `Sincronizado ${haceHoras(sensor.horas)}` : "Sin lecturas todavía"}
        {sensor.horas !== null && !sensor.reciente && ` · más de ${reciente} días sin datos nuevos`}
      </p>
      <p className="truncate text-[11px] text-muted-foreground">
        {sensor.dispositivo} · {rango}
      </p>
      <div className="mt-2">
        <GraficoDias sensor={sensor} dias={dias} />
      </div>
    </div>
  );
}

/**
 * Temperatura y humedad del suelo del lote, de los sensores de Monitoreo
 * ambiental. Las lecturas llegan cuando la app del celular sincroniza: por eso
 * cada valor dice hace cuánto llegó.
 */
export function CondicionesLote({ loteId }: { loteId: number }) {
  const { datos, error } = useCarga(() => agro.condicionesLote(loteId, 7), [loteId]);

  return (
    <div>
      <h3 className="mb-1 text-xs font-black text-muted-foreground uppercase">Condiciones del lote</h3>
      <p className="mb-3 text-[11px] text-muted-foreground">
        Sensores de Monitoreo ambiental. No es en vivo: los datos llegan cuando la app los sincroniza.
      </p>
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : !datos ? (
        <Cargando />
      ) : datos.sensores.length === 0 ? (
        <p className="flex items-center gap-2 rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
          <WifiOff size={14} className="shrink-0" />
          {datos.disponible
            ? "Este lote no tiene sensores de temperatura ni de humedad."
            : "El módulo de Monitoreo ambiental aún no tiene datos en la base."}
        </p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {datos.sensores.map((s) => (
              <TarjetaSensor key={s.id} sensor={s} dias={datos.dias} reciente={datos.dias_reciente} />
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Punto = promedio del día; línea = mínimo y máximo; franja verde = rango aceptable del sensor.
          </p>
        </>
      )}
    </div>
  );
}
