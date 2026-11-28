import { Activity } from "lucide-react";
import { Sensores } from "@/components/sensores";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function SensoresPage() {
  return (
    <RequierePermiso permisos={["MONITOREO_CONSULTAR", "AGRO_LOTES"]} titulo="Sensores">
      <div className="space-y-6">
        <Encabezado
          icono={<Activity size={24} />}
          titulo="Sensores"
          descripcion="Temperatura, humedad, pH y demás mediciones de las estaciones de cada lote, con su historial."
        />
        <Sensores />
      </div>
    </RequierePermiso>
  );
}
