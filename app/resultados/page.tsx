import { ClipboardCheck } from "lucide-react";
import { Resultados } from "@/components/resultados";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function ResultadosPage() {
  return (
    <RequierePermiso permisos={["AGRO_ACTIVIDADES"]} titulo="Resultados">
      <div className="space-y-6">
        <Encabezado
          icono={<ClipboardCheck size={24} />}
          titulo="Resultados"
          descripcion="Lo que registraron los estudiantes al terminar sus tareas. Valídalo o anúlalo indicando el motivo."
        />
        <Resultados />
      </div>
    </RequierePermiso>
  );
}
