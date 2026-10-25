import { Map as MapIcon } from "lucide-react";
import { Lotes } from "@/components/lotes";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function LotesPage() {
  return (
    <RequierePermiso permisos={["AGRO_LOTES"]} titulo="Lotes y plantas">
      <div className="space-y-6">
        <Encabezado
          icono={<MapIcon size={24} />}
          titulo="Lotes y plantaciones"
          descripcion="Etapa, edad y número de árboles de cada lote. Abre un lote para ver su historial."
        />
        <Lotes />
      </div>
    </RequierePermiso>
  );
}
