"use client";

import { useState } from "react";
import { Bug, Lightbulb, ListChecks } from "lucide-react";
import { DiasReinspeccion, Recomendaciones } from "./recomendaciones";
import { TiposActividad } from "./tipos-actividad";
import { cn } from "@/lib/utils";

const PESTANAS = [
  { id: "recomendaciones", texto: "Recomendaciones", icono: <Lightbulb size={14} /> },
  { id: "tipos", texto: "Tipos de actividad", icono: <ListChecks size={14} /> },
  { id: "reinspeccion", texto: "Reinspección (Sanidad)", icono: <Bug size={14} /> },
] as const;

type Pestana = (typeof PESTANAS)[number]["id"];

/** Pestaña inicial desde la URL (?pestana=tipos). */
function inicial(): Pestana {
  if (typeof window === "undefined") return "recomendaciones";
  const p = new URLSearchParams(window.location.search).get("pestana");
  return PESTANAS.find((x) => x.id === p)?.id ?? "recomendaciones";
}

/**
 * Las tres configuraciones del apartado, cada una en su pestaña (antes iban una
 * debajo de otra y los tipos de actividad quedaban escondidos al final).
 */
export function PaginaRecomendaciones() {
  const [pestana, setPestana] = useState<Pestana>(inicial);
  return (
    <div className="space-y-4">
      <div
        className="custom-scrollbar flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1"
        role="tablist"
      >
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
      {pestana === "recomendaciones" && <Recomendaciones />}
      {pestana === "tipos" && <TiposActividad />}
      {pestana === "reinspeccion" && <DiasReinspeccion />}
    </div>
  );
}
