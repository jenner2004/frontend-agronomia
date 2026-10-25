import { Package } from "lucide-react";
import { Insumos } from "@/components/insumos";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function InsumosPage() {
  return (
    <RequierePermiso permisos={["AGRO_INSUMOS"]} titulo="Insumos">
      <div className="space-y-6">
        <Encabezado
          icono={<Package size={24} />}
          titulo="Insumos"
          descripcion="Stock de fertilizantes, abonos y demás recursos; lo planificado en el calendario y lo que se ha usado."
        />
        <Insumos />
      </div>
    </RequierePermiso>
  );
}
