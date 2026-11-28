"use client";

import { useSesion } from "@/components/sesion";
import { PanelDecisiones } from "@/components/panel-decisiones";
import { MisTareas } from "@/components/mis-tareas";
import { BusquedaAgronomica } from "@/components/busqueda";
import { fechaLarga, hoy } from "@/lib/fechas";

/**
 * Inicio del sistema (frontend-login lo muestra en /dashboard). Quien tiene el
 * panel de decisiones (docentes y administradores) ve alertas, indicadores,
 * agenda y el estado de los lotes; el estudiante ve sus tareas.
 */
export default function InicioPage() {
  const { perfil, permisos } = useSesion();
  const conPanel = permisos.has("AGRO_DASHBOARD");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-muted-foreground first-letter:uppercase">
            {fechaLarga(hoy())}
          </p>
          <h1 className="text-2xl font-black tracking-tight text-foreground">
            Hola, {perfil.nombres}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {conPanel
              ? "Esto es lo que necesita tu atención en el cultivo."
              : "Este es el resumen de tus actividades."}
          </p>
        </div>
        {conPanel && <BusquedaAgronomica permisos={permisos} />}
      </div>
      {conPanel ? <PanelDecisiones permisos={permisos} /> : <MisTareas />}
    </div>
  );
}
