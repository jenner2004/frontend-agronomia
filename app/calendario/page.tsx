import { Suspense } from "react";
import { CalendarDays } from "lucide-react";
import { Calendario } from "@/components/calendario";
import { Cargando, Encabezado, RequierePermiso } from "@/components/ui";

export default function CalendarioPage() {
  return (
    <RequierePermiso permisos={["AGRO_ACTIVIDADES"]} titulo="Calendario de actividades">
      <div className="space-y-6">
        <Encabezado
          icono={<CalendarDays size={24} />}
          titulo="Calendario de actividades"
          descripcion="Planifica, asigna y reprograma las actividades del cultivo. Arrastra una actividad para moverla."
        />
        <Suspense fallback={<Cargando />}>
          <Calendario />
        </Suspense>
      </div>
    </RequierePermiso>
  );
}
