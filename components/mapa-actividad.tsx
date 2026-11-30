"use client";

import { LayoutGrid } from "lucide-react";
import { agro, Planificacion, Resultado } from "@/services/agronomia";
import { colorLote } from "@/lib/terrenos";
import { MapaTerreno } from "./mapa-terreno";
import { plural, useCarga } from "./ui";

/**
 * Mapa del lote de una actividad que marcó plantas (v14): las de la actividad
 * con su color, las demás opacas, ✓ en las ya registradas y borde rojo en las
 * que tienen un registro anulado sin volver a registrar. Es lo mismo que ve el
 * estudiante en la app de Producción. Los lotes sin cuadrícula no lo muestran.
 */
export function MapaDeActividad({ actividad: a }: { actividad: Planificacion }) {
  const deProduccion = a.app_registro !== "SANIDAD";
  const plantas = useCarga(() => agro.plantas(a.lote_id), [a.lote_id]);
  const resultados = useCarga<Resultado[]>(
    () => (deProduccion ? agro.resultados({ planificacion_id: a.id }) : Promise.resolve([])),
    [a.id, deProduccion],
  );

  const todas = (plantas.datos ?? []).filter((p) => p.fila && p.columna);
  if (!todas.length) return null;

  const marcadas = new Set(a.plantas.map((p) => p.id));
  const registros = resultados.datos ?? [];
  const validas = new Map<number, number>(); // planta → estudiantes que la registraron
  const anuladas = new Set<number>();
  for (const r of registros) {
    if (r.planta_id == null) continue;
    if (r.estado === "ANULADO") anuladas.add(r.planta_id);
    else validas.set(r.planta_id, (validas.get(r.planta_id) ?? 0) + 1);
  }
  for (const id of validas.keys()) anuladas.delete(id);

  // Fotos que cuentan, por planta (la evidencia llega repetida en cada registro de la tarea).
  const idPorCodigo = new Map(todas.map((p) => [p.codigo_planta, p.id]));
  const vistas = new Set<number>();
  const fotos = new Map<number, number>();
  for (const r of registros) {
    for (const f of r.evidencia?.fotos ?? []) {
      if (vistas.has(f.id) || !f.cuenta || !f.codigo_planta) continue;
      vistas.add(f.id);
      const id = idPorCodigo.get(f.codigo_planta);
      if (id) fotos.set(id, (fotos.get(id) ?? 0) + 1);
    }
  }

  const notas: Record<number, string> = {};
  for (const p of todas) {
    if (!marcadas.has(p.id)) notas[p.id] = "fuera de la actividad";
    else
      notas[p.id] = [
        validas.has(p.id)
          ? `registrada${a.asignados.length > 1 ? ` por ${plural(validas.get(p.id)!, "estudiante", "estudiantes")}` : ""}`
          : anuladas.has(p.id)
            ? "registro anulado: falta volver a registrarla"
            : "sin registrar",
        fotos.get(p.id) ? plural(fotos.get(p.id)!, "foto", "fotos") : "",
      ]
        .filter(Boolean)
        .join(" · ");
  }

  const rect = {
    fila_inicio: Math.min(...todas.map((p) => p.fila!)),
    fila_fin: Math.max(...todas.map((p) => p.fila!)),
    col_inicio: Math.min(...todas.map((p) => p.columna!)),
    col_fin: Math.max(...todas.map((p) => p.columna!)),
  };
  const registradas = [...marcadas].filter((id) => validas.has(id)).length;
  const conFoto = [...marcadas].filter((id) => fotos.has(id)).length;

  return (
    <div className="space-y-2">
      <h3 className="flex flex-wrap items-baseline justify-between gap-2 text-xs font-black text-muted-foreground uppercase">
        <span className="flex items-center gap-2">
          <LayoutGrid size={14} /> Mapa de la actividad
        </span>
        <span className="text-[11px] font-semibold normal-case">
          {plural(marcadas.size, "planta", "plantas")}
          {deProduccion && ` · ${registradas} registradas · ${conFoto} con foto`}
        </span>
      </h3>
      <MapaTerreno
        columnas={rect.col_fin}
        filas={rect.fila_fin}
        soloLote={rect}
        lotes={[{ id: a.lote_id, nombre: a.lote, color: a.color ?? colorLote(0), ...rect }]}
        plantas={todas}
        elegidas={[...marcadas]}
        registradas={deProduccion ? [...validas.keys()] : []}
        anuladas={[...anuladas]}
        atenuadas={todas.filter((p) => !marcadas.has(p.id)).map((p) => p.id)}
        notas={notas}
      />
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[3px] bg-muted-foreground/45 ring-2 ring-foreground ring-offset-1 ring-offset-background" />{" "}
          De la actividad
        </span>
        {deProduccion && (
          <>
            <span className="flex items-center gap-1.5">
              <span className="flex h-3 w-3 items-center justify-center rounded-[3px] bg-muted-foreground/45 text-[8px] text-card">
                ✓
              </span>{" "}
              Registrada
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-[3px] bg-muted-foreground/45 outline-2 -outline-offset-2 outline-destructive" />{" "}
              Registro anulado
            </span>
          </>
        )}
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[3px] bg-muted-foreground/45 opacity-30" /> Fuera de la actividad
        </span>
        <span>Pase el cursor por un árbol para ver sus fotos.</span>
      </div>
      {resultados.error && <p className="text-xs text-destructive">{resultados.error}</p>}
    </div>
  );
}
