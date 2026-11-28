import { Lightbulb } from "lucide-react";
import { DiasReinspeccion, Recomendaciones } from "@/components/recomendaciones";
import { TiposActividad } from "@/components/tipos-actividad";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function RecomendacionesPage() {
  return (
    <RequierePermiso permisos={["AGRO_RECOMENDACIONES"]} titulo="Recomendaciones">
      <div className="space-y-6">
        <Encabezado
          icono={<Lightbulb size={24} />}
          titulo="Recomendaciones y configuración"
          descripcion="Reglas que generan las sugerencias del calendario, tipos de actividad y días de reinspección."
        />
        <Recomendaciones />
        <TiposActividad />
        <DiasReinspeccion />
      </div>
    </RequierePermiso>
  );
}
