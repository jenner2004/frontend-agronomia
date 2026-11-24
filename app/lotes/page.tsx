import { Suspense } from "react";
import { Map as MapIcon } from "lucide-react";
import { Terrenos } from "@/components/terrenos";
import { Cargando, Encabezado, RequierePermiso } from "@/components/ui";

export default function LotesPage() {
  return (
    <RequierePermiso permisos={["AGRO_LOTES"]} titulo="Terrenos, lotes y plantas">
      <div className="space-y-6">
        <Encabezado
          icono={<MapIcon size={24} />}
          titulo="Terrenos, lotes y plantas"
          descripcion="Cada terreno es una cuadrícula de árboles: repártelo en lotes y abre un lote para ver sus plantas y su historial."
        />
        {/* Terrenos lee ?lote= de la URL (useSearchParams necesita Suspense). */}
        <Suspense fallback={<Cargando />}>
          <Terrenos />
        </Suspense>
      </div>
    </RequierePermiso>
  );
}
