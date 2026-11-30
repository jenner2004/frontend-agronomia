"use client";

import { useEffect, useMemo, useState } from "react";
import type { EstadoPlanta, Rectangulo } from "@/services/agronomia";
import { cn } from "@/lib/utils";

export interface LoteEnMapa extends Rectangulo {
  id: number;
  nombre: string;
  color: string;
  /** Sin plantas todavía (terreno en preparación): se pinta más claro. */
  sinPlantas?: boolean;
}

export interface PlantaEnMapa {
  id: number;
  codigo_planta: string;
  estado_planta: EstadoPlanta;
  fila: number | null;
  columna: number | null;
}

const TEXTO_ESTADO: Record<EstadoPlanta, string> = {
  ACTIVA: "Activa",
  EN_PRODUCCION: "En producción",
  ENFERMA: "Enferma",
  INACTIVA: "Muerta o hueco",
};

const dentro = (r: Rectangulo, f: number, c: number) =>
  f >= r.fila_inicio && f <= r.fila_fin && c >= r.col_inicio && c <= r.col_fin;

/**
 * Cuadrícula de un terreno: un cuadro por árbol, coloreado por lote.
 * Con `onSeleccion`, se arrastra sobre celdas libres para marcar un lote nuevo.
 * Con `soloLote`, muestra solo ese rectángulo (mapa de las plantas de un lote).
 */
export function MapaTerreno({
  columnas,
  filas,
  lotes,
  plantas = [],
  onSeleccion,
  onLote,
  onPlanta,
  soloLote,
  elegidas = [],
  afectadas = [],
  registradas,
  anuladas = [],
  atenuadas = [],
  notas = {},
}: {
  columnas: number;
  filas: number;
  lotes: LoteEnMapa[];
  plantas?: PlantaEnMapa[];
  onSeleccion?: (r: Rectangulo) => void;
  onLote?: (id: number) => void;
  onPlanta?: (p: PlantaEnMapa) => void;
  soloLote?: Rectangulo;
  /** Plantas marcadas (la elegida en el detalle del lote, o las de una actividad). */
  elegidas?: number[];
  /** Plantas con una afectación activa registrada por Sanidad. */
  afectadas?: number[];
  /** Mapa de una actividad: plantas ya registradas (llevan ✓). Sin esta lista, el ✓ va en las elegidas. */
  registradas?: number[];
  /** Plantas con un registro anulado que aún no se vuelve a registrar (borde rojo). */
  anuladas?: number[];
  /** Plantas fuera de la actividad: se ven opacas. */
  atenuadas?: number[];
  /** Texto extra del título de cada planta (por id). */
  notas?: Record<number, string>;
}) {
  const [arrastre, setArrastre] = useState<{ f0: number; c0: number; f1: number; c1: number } | null>(null);
  const zona = soloLote ?? { fila_inicio: 1, fila_fin: filas, col_inicio: 1, col_fin: columnas };
  const nCol = zona.col_fin - zona.col_inicio + 1;
  const nFil = zona.fila_fin - zona.fila_inicio + 1;
  const celda = Math.max(16, Math.min(40, Math.floor(640 / nCol)));

  const plantaEn = new Map(
    plantas.filter((p) => p.fila && p.columna).map((p) => [`${p.fila}-${p.columna}`, p]),
  );
  const loteEn = (f: number, c: number) => lotes.find((l) => dentro(l, f, c));
  const seleccion = useMemo(
    () =>
      arrastre && {
        fila_inicio: Math.min(arrastre.f0, arrastre.f1),
        fila_fin: Math.max(arrastre.f0, arrastre.f1),
        col_inicio: Math.min(arrastre.c0, arrastre.c1),
        col_fin: Math.max(arrastre.c0, arrastre.c1),
      },
    [arrastre],
  );

  // Soltar el ratón en cualquier parte termina la selección.
  useEffect(() => {
    if (!seleccion) return;
    const soltar = () => {
      setArrastre(null);
      onSeleccion?.(seleccion);
    };
    window.addEventListener("pointerup", soltar);
    return () => window.removeEventListener("pointerup", soltar);
  }, [seleccion, onSeleccion]);

  const filasZona = Array.from({ length: nFil }, (_, i) => zona.fila_inicio + i);
  const colsZona = Array.from({ length: nCol }, (_, i) => zona.col_inicio + i);

  return (
    <div className="custom-scrollbar overflow-x-auto pb-1">
      <div
        className="inline-grid gap-[3px] select-none"
        style={{ gridTemplateColumns: `28px repeat(${nCol}, ${celda}px)` }}
        role="grid"
        aria-label="Mapa del terreno"
      >
        <span />
        {colsZona.map((c) => (
          <span key={c} className="text-center text-[10px] font-semibold text-muted-foreground tabular-nums">
            {c}
          </span>
        ))}
        {filasZona.map((f) => (
          <div key={f} className="contents" role="row">
            <span className="flex items-center pr-1 text-[10px] font-semibold text-muted-foreground tabular-nums">
              F{f}
            </span>
            {colsZona.map((c) => {
              const lote = loteEn(f, c);
              const planta = plantaEn.get(`${f}-${c}`);
              const elegida = seleccion && dentro(seleccion, f, c);
              const muerta = planta?.estado_planta === "INACTIVA";
              const conCheck = planta && (registradas ? registradas.includes(planta.id) : elegidas.includes(planta.id));
              const titulo = planta
                ? `${planta.codigo_planta} · ${TEXTO_ESTADO[planta.estado_planta]}${afectadas.includes(planta.id) ? " · con afectación activa" : ""}${notas[planta.id] ? ` · ${notas[planta.id]}` : ""}`
                : lote
                  ? `${lote.nombre} · fila ${f}, columna ${c}`
                  : `Libre · fila ${f}, columna ${c}`;
              return (
                <div
                  key={c}
                  role="gridcell"
                  title={titulo}
                  aria-label={titulo}
                  onPointerDown={(e) => {
                    if (!lote && onSeleccion) {
                      e.preventDefault();
                      setArrastre({ f0: f, c0: c, f1: f, c1: c });
                    }
                  }}
                  onPointerEnter={() => arrastre && setArrastre({ ...arrastre, f1: f, c1: c })}
                  onClick={() => {
                    if (planta && onPlanta) onPlanta(planta);
                    else if (lote && onLote) onLote(lote.id);
                  }}
                  className={cn(
                    "relative flex items-center justify-center rounded-[4px] text-[9px] font-black transition-[filter]",
                    lote ? "cursor-pointer hover:brightness-110" : onSeleccion ? "cursor-crosshair" : "",
                    !lote && "border border-dashed border-border bg-muted/30",
                    elegida && "ring-2 ring-primary ring-offset-1 ring-offset-background",
                    planta &&
                      afectadas.includes(planta.id) &&
                      "outline-2 -outline-offset-2 outline-destructive outline-dashed",
                    planta &&
                      elegidas.includes(planta.id) &&
                      "ring-2 ring-foreground ring-offset-1 ring-offset-background",
                    planta && anuladas.includes(planta.id) && "outline-2 -outline-offset-2 outline-destructive",
                    planta && atenuadas.includes(planta.id) && "opacity-30",
                  )}
                  style={{
                    width: celda,
                    height: celda,
                    backgroundColor: lote
                      ? muerta
                        ? "var(--muted)"
                        : `color-mix(in oklab, ${lote.color} ${lote.sinPlantas ? 25 : 70}%, var(--card))`
                      : undefined,
                  }}
                >
                  {muerta && <span className="text-muted-foreground">×</span>}
                  {planta && !muerta && conCheck && <span className="text-[11px] text-card">✓</span>}
                  {planta?.estado_planta === "ENFERMA" && (
                    <span className="h-2 w-2 rounded-full bg-destructive ring-1 ring-card" />
                  )}
                  {planta?.estado_planta === "EN_PRODUCCION" && (
                    <span className="h-1.5 w-1.5 rounded-full bg-card" />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Leyenda de los estados de las plantas en el mapa. */
export function LeyendaMapa({
  conLibres = true,
  conAfectadas = false,
}: {
  conLibres?: boolean;
  conAfectadas?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
      <span>El color de cada cuadro es su lote.</span>
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-[3px] bg-muted-foreground/45" /> Planta activa
      </span>
      <span className="flex items-center gap-1.5">
        <span className="flex h-3 w-3 items-center justify-center rounded-[3px] bg-muted-foreground/45">
          <span className="h-1 w-1 rounded-full bg-card" />
        </span>{" "}
        En producción
      </span>
      <span className="flex items-center gap-1.5">
        <span className="flex h-3 w-3 items-center justify-center rounded-[3px] bg-muted-foreground/45">
          <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
        </span>{" "}
        Enferma
      </span>
      <span className="flex items-center gap-1.5">
        <span className="flex h-3 w-3 items-center justify-center rounded-[3px] bg-muted text-[8px]">×</span>
        Muerta o hueco
      </span>
      {conAfectadas && (
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[3px] bg-muted-foreground/45 outline-2 -outline-offset-2 outline-destructive outline-dashed" />{" "}
          Afectación activa (Sanidad)
        </span>
      )}
      {conLibres && (
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[3px] border border-dashed border-border bg-muted/30" /> Libre:
          arrastra para crear un lote
        </span>
      )}
    </div>
  );
}

export { TEXTO_ESTADO as TEXTO_ESTADO_PLANTA };
