import { BarChart3 } from "lucide-react";
import { Encabezado, RequierePermiso, Vacio } from "@/components/ui";

export default function ReportesPage() {
  return (
    <RequierePermiso permisos={["AGRO_REPORTES"]} titulo="Reportes">
      <div className="space-y-6">
        <Encabezado
          icono={<BarChart3 size={24} />}
          titulo="Reportes"
          descripcion="Indicadores, historial por lote y reportes agronómicos."
        />
        <Vacio
          icono={<BarChart3 size={22} />}
          titulo="Apartado en desarrollo"
          texto="Los reportes se construirán sobre las actividades, insumos y lotes ya registrados."
        />
      </div>
    </RequierePermiso>
  );
}
