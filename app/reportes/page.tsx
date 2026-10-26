import { BarChart3 } from "lucide-react";
import { Reportes } from "@/components/reportes";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function ReportesPage() {
  return (
    <RequierePermiso permisos={["AGRO_REPORTES"]} titulo="Reportes">
      <div className="space-y-6">
        <div className="print:hidden">
          <Encabezado
            icono={<BarChart3 size={24} />}
            titulo="Reportes"
            descripcion="Cumplimiento de actividades, consumo de insumos, hoja de vida de cada lote, desempeño de los estudiantes y uso de las recomendaciones."
          />
        </div>
        <Reportes />
      </div>
    </RequierePermiso>
  );
}
