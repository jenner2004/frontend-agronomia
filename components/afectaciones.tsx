"use client";

import { Bug, ShieldAlert } from "lucide-react";
import type { Afectacion, Afectaciones } from "@/services/agronomia";
import { fechaCorta } from "@/lib/fechas";
import { cn } from "@/lib/utils";

const ESTILO_SEVERIDAD: Record<string, string> = {
  SEVERA: "bg-destructive/10 text-destructive",
  MODERADA: "bg-warning/15 text-warning-foreground dark:text-warning",
  LEVE: "bg-muted text-muted-foreground",
};

/** Plantas con alguna afectación activa (para marcarlas en el mapa). */
export const plantasAfectadas = (a: Afectacion[] | undefined) => [
  ...new Set((a ?? []).filter((x) => x.activa).map((x) => x.planta_id)),
];

function estadoTexto(a: Afectacion) {
  if (a.estado === "ANULADO") return "Anulada";
  if (a.fecha_resolucion) return `Resuelta el ${fechaCorta(a.fecha_resolucion, true)}`;
  return "Activa";
}

/**
 * Afectaciones que registró Sanidad (Abad). Solo se leen: se registran,
 * validan y resuelven en la app de Sanidad.
 */
export function ListaAfectaciones({
  datos,
  conPlanta = true,
  vacio = "Sin afectaciones registradas.",
}: {
  datos: Afectaciones | null;
  conPlanta?: boolean;
  vacio?: string;
}) {
  if (!datos) return <p className="text-xs text-muted-foreground">Cargando…</p>;
  if (!datos.disponible) {
    return (
      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <ShieldAlert size={14} className="mt-0.5 shrink-0" />
        El módulo de Sanidad aún no registra afectaciones en la base compartida.
      </p>
    );
  }
  if (!datos.afectaciones.length) return <p className="text-xs text-muted-foreground">{vacio}</p>;
  return (
    <ul className="divide-y divide-border rounded-lg border border-border text-sm">
      {datos.afectaciones.map((a) => (
        <li
          key={a.id}
          className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2", !a.activa && "opacity-70")}
        >
          <Bug size={14} className={a.activa ? "text-destructive" : "text-muted-foreground"} />
          <span className="font-semibold text-foreground">{a.nombre ?? "Sin ficha"}</span>
          <span className="text-xs text-muted-foreground">
            {a.tipo === "PLAGA" ? "Plaga" : a.tipo === "ENFERMEDAD" ? "Enfermedad" : a.tipo}
            {conPlanta && ` · ${a.codigo_planta}`} · {fechaCorta(a.fecha_deteccion, true)}
            {a.registrado_por && ` · ${a.registrado_por}`}
          </span>
          <span className="ml-auto flex items-center gap-1.5">
            {a.severidad && (
              <span
                className={cn("rounded-md px-2 py-0.5 text-[11px] font-bold", ESTILO_SEVERIDAD[a.severidad])}
              >
                {a.severidad.charAt(0) + a.severidad.slice(1).toLowerCase()}
              </span>
            )}
            <span
              className={cn(
                "rounded-md px-2 py-0.5 text-[11px] font-bold",
                a.activa ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground",
              )}
            >
              {estadoTexto(a)}
            </span>
          </span>
          {a.observacion && <p className="w-full text-xs text-muted-foreground">{a.observacion}</p>}
        </li>
      ))}
    </ul>
  );
}
