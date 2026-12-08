import { ListTodo } from "lucide-react";
import { SeguimientoTareas } from "@/components/seguimiento";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function SeguimientoPage() {
  return (
    <RequierePermiso permisos={["AGRO_ACTIVIDADES"]} titulo="Seguimiento">
      <div className="space-y-6">
        <Encabezado
          icono={<ListTodo size={24} />}
          titulo="Seguimiento de tareas"
          descripcion="Las tareas que asignaste y cómo va cada estudiante: sin empezar, en proceso, vencidas o terminadas, con lo que ya registró."
        />
        <SeguimientoTareas />
      </div>
    </RequierePermiso>
  );
}
