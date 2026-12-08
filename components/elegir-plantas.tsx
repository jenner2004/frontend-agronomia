"use client";

import { useState } from "react";
import type { Planta } from "@/services/agronomia";
import { colorLote } from "@/lib/terrenos";
import { cn } from "@/lib/utils";
import { LeyendaMapa, MapaTerreno } from "./mapa-terreno";
import { plural } from "./ui";

/**
 * Plantas de una actividad: todo el lote (lista vacía) o las que se toquen en
 * el mapa del lote. Las muertas o huecos no se pueden elegir. Los lotes de
 * antes de los terrenos no tienen posición: se eligen por código.
 */
export function ElegirPlantas({
  plantas,
  elegidas,
  onCambio,
  cargando,
}: {
  plantas: Planta[];
  elegidas: number[];
  onCambio: (ids: number[]) => void;
  cargando?: boolean;
}) {
  const vivas = plantas.filter((p) => p.estado_planta !== "INACTIVA");
  // Elegir plantas sin haber tocado ninguna todavía sigue siendo «todo el lote».
  const [elegir, setElegir] = useState(elegidas.length > 0);
  const alternar = (id: number) =>
    onCambio(elegidas.includes(id) ? elegidas.filter((x) => x !== id) : [...elegidas, id]);

  if (cargando) return <p className="text-xs text-muted-foreground">Cargando las plantas del lote…</p>;
  if (!plantas.length) {
    return (
      <p className="text-xs text-muted-foreground">
        El lote no tiene plantas registradas: la actividad es para todo el lote.
      </p>
    );
  }

  const conPosicion = plantas.filter((p) => p.fila && p.columna);
  const rect = conPosicion.length && {
    fila_inicio: Math.min(...conPosicion.map((p) => p.fila!)),
    fila_fin: Math.max(...conPosicion.map((p) => p.fila!)),
    col_inicio: Math.min(...conPosicion.map((p) => p.columna!)),
    col_fin: Math.max(...conPosicion.map((p) => p.columna!)),
  };

  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Plantas de la actividad" className="flex flex-wrap gap-2">
        {[
          {
            valor: false,
            texto: `Todo el lote (${plural(vivas.length, "planta", "plantas")}`
              + (plantas.length > vivas.length ? `; ${plural(plantas.length - vivas.length, "inactiva no cuenta", "inactivas no cuentan")})` : ")"),
          },
          {
            valor: true,
            texto: elegidas.length ? `Plantas elegidas (${elegidas.length})` : "Elegir plantas",
          },
        ].map((x) => (
          <button
            key={String(x.valor)}
            type="button"
            role="radio"
            aria-checked={elegir === x.valor}
            onClick={() => {
              setElegir(x.valor);
              if (!x.valor) onCambio([]);
            }}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors",
              elegir === x.valor
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:bg-muted",
            )}
          >
            {x.texto}
          </button>
        ))}
        {elegir && elegidas.length > 0 && (
          <button
            type="button"
            onClick={() => onCambio([])}
            className="text-xs font-semibold text-muted-foreground underline-offset-2 hover:underline"
          >
            Quitar selección
          </button>
        )}
      </div>
      {elegir && (
        <>
          <p className="text-xs text-muted-foreground">
            Toca las plantas para elegirlas o quitarlas. Sin ninguna elegida, la actividad es para todo el
            lote.
          </p>
          {rect ? (
            <>
              <MapaTerreno
                columnas={rect.col_fin}
                filas={rect.fila_fin}
                soloLote={rect}
                lotes={[{ id: 0, nombre: "Lote", color: colorLote(0), ...rect }]}
                plantas={plantas}
                elegidas={elegidas}
                onPlanta={(p) => p.estado_planta !== "INACTIVA" && alternar(p.id)}
              />
              <LeyendaMapa conLibres={false} />
            </>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {vivas.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={elegidas.includes(p.id)}
                  onClick={() => alternar(p.id)}
                  className={cn(
                    "rounded-lg border px-2 py-1 text-xs font-semibold",
                    elegidas.includes(p.id) ? "border-primary bg-primary/10 text-primary" : "border-border",
                  )}
                >
                  {p.codigo_planta}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
