"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  ClipboardList,
  Clock,
  Lightbulb,
  Loader2,
  MapPin,
  Package,
  Pencil,
  Repeat,
  ShieldAlert,
  Users,
  XCircle,
} from "lucide-react";
import { agro, Catalogos, Planificacion, Resultado, Sugerencia } from "@/services/agronomia";
import { edadTexto, fechaCorta, fechaLarga, hoy } from "@/lib/fechas";
import { ListaAfectaciones } from "./afectaciones";
import { MapaDeActividad } from "./mapa-actividad";
import { agruparPorTarea, GrupoResultados } from "./resultados";
import { SelectorEstudiantes } from "./selector-estudiantes";
import {
  EstadoBadge,
  Modal,
  PrioridadBadge,
  PuntoColor,
  claseBoton,
  claseBotonSecundario,
  claseControl,
  mensajeError,
  useCarga,
  plural,
} from "./ui";
import { cn } from "@/lib/utils";

/** Lo que encontró Sanidad en esta inspección (sus afectaciones con tarea_id de estas tareas). */
function AfectacionesDeActividad({ id }: { id: number }) {
  const { datos, error } = useCarga(() => agro.afectaciones({ planificacion_id: id }), [id]);
  return (
    <div>
      <h3 className="mb-2 flex items-center gap-2 text-xs font-black text-muted-foreground uppercase">
        <ShieldAlert size={14} /> Hallazgos de la inspección
      </h3>
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : (
        <ListaAfectaciones datos={datos} vacio="La app de Sanidad aún no registra hallazgos de esta inspección." />
      )}
    </div>
  );
}

/** Lo que devolvieron los estudiantes de esta actividad, para validarlo aquí mismo. */
function ResultadosDeActividad({ id }: { id: number }) {
  const { datos, error } = useCarga(() => agro.resultados({ planificacion_id: id }), [id]);
  const [cambios, setCambios] = useState<Record<number, Resultado>>({});
  const lista = (datos ?? []).map((r) => cambios[r.id] ?? r);
  return (
    <div>
      <h3 className="mb-2 flex items-center gap-2 text-xs font-black text-muted-foreground uppercase">
        <ClipboardList size={14} /> Resultados devueltos
      </h3>
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : !datos ? (
        <p className="text-xs text-muted-foreground">Cargando…</p>
      ) : lista.length === 0 ? (
        <p className="text-xs text-muted-foreground">Las tareas terminadas aún no tienen datos registrados.</p>
      ) : (
        <div className="space-y-2">
          {agruparPorTarea(lista).map((g) => (
            <GrupoResultados
              key={g[0].tarea_id}
              registros={g}
              compacta
              onCambio={(cambiados) =>
                setCambios((c) => ({ ...c, ...Object.fromEntries(cambiados.map((n) => [n.id, n])) }))
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Detalle de una actividad: asignaciones, insumos, edición y cancelación. */
export function DetalleActividad({
  actividad,
  catalogos,
  onCerrar,
  onEditar,
  onCambio,
}: {
  actividad: Planificacion | null;
  catalogos: Catalogos;
  onCerrar: () => void;
  onEditar: (p: Planificacion) => void;
  onCambio: (mensaje: string, tipo?: "ok" | "error") => void;
}) {
  // El padre lo vuelve a montar (key) al cambiar de actividad.
  const [modo, setModo] = useState<"ver" | "asignar" | "cancelar">("ver");
  const [cursoId, setCursoId] = useState<number | null>(actividad?.curso_id ?? null);
  const [seleccion, setSeleccion] = useState<number[]>(actividad?.asignados.map((a) => a.usuario_id) ?? []);
  const [ocupado, setOcupado] = useState(false);

  if (!actividad) return null;
  const a = actividad;
  const terminadas = a.asignados.filter((x) => x.estado === "FINALIZADA").length;
  const pendientes = a.asignados.length - terminadas;

  const guardarAsignacion = async () => {
    setOcupado(true);
    try {
      const r = await agro.asignar(a.id, seleccion, cursoId ?? undefined);
      onCambio(`Asignada a ${plural(r.asignados.length, "estudiante", "estudiantes")}`);
    } catch (e) {
      onCambio(mensajeError(e), "error");
    } finally {
      setOcupado(false);
    }
  };

  const cancelar = async (serie: boolean) => {
    setOcupado(true);
    try {
      const r = await agro.cancelar(a.id, serie);
      onCambio(
        r.tareas_canceladas
          ? `${r.tareas_canceladas === 1 ? "Se canceló 1 tarea sin terminar" : `Se cancelaron ${r.tareas_canceladas} tareas sin terminar`}; la actividad sigue con ${plural(r.terminadas, "terminada", "terminadas")}`
            + (r.canceladas ? ` y se cancelaron ${plural(r.canceladas, "actividad siguiente", "actividades siguientes")}` : "")
          : r.canceladas > 1 ? `${r.canceladas} actividades canceladas` : "Actividad cancelada",
      );
    } catch (e) {
      onCambio(mensajeError(e), "error");
    } finally {
      setOcupado(false);
    }
  };

  const pie =
    modo === "asignar" ? (
      <>
        <button type="button" onClick={() => setModo("ver")} className={claseBotonSecundario}>
          Volver
        </button>
        <button type="button" onClick={guardarAsignacion} disabled={ocupado} className={claseBoton}>
          {ocupado && <Loader2 size={16} className="animate-spin" />} Guardar asignación
        </button>
      </>
    ) : modo === "cancelar" ? (
      <>
        <button type="button" onClick={() => setModo("ver")} className={claseBotonSecundario}>
          No cancelar
        </button>
        {a.serie_id && (
          <button
            type="button"
            onClick={() => cancelar(true)}
            disabled={ocupado}
            className={claseBotonSecundario}
          >
            Esta y las siguientes
          </button>
        )}
        <button
          type="button"
          onClick={() => cancelar(false)}
          disabled={ocupado}
          className={`${claseBoton} bg-destructive text-destructive-foreground`}
        >
          {ocupado && <Loader2 size={16} className="animate-spin" />}{" "}
          {terminadas > 0 ? "Cancelar las que faltan" : a.serie_id ? "Solo esta" : "Cancelar actividad"}
        </button>
      </>
    ) : (
      <>
        {/* Terminada por todos = ya se hizo: no se cancela. */}
        {(terminadas === 0 || pendientes > 0) && (
          <button
            type="button"
            onClick={() => setModo("cancelar")}
            className={`${claseBotonSecundario} text-destructive`}
          >
            <XCircle size={16} /> {terminadas > 0 ? "Cancelar lo que falta" : "Cancelar"}
          </button>
        )}
        <button type="button" onClick={() => onEditar(a)} className={claseBotonSecundario}>
          <Pencil size={16} /> Editar
        </button>
        <button type="button" onClick={() => setModo("asignar")} className={claseBoton}>
          <Users size={16} /> {a.asignados.length ? "Cambiar estudiantes" : "Asignar estudiantes"}
        </button>
      </>
    );

  return (
    <Modal abierto onCerrar={onCerrar} titulo={a.titulo} subtitulo={a.tipo} pie={pie} ancho="max-w-xl">
      {modo === "asignar" ? (
        <SelectorEstudiantes
          cursos={catalogos.cursos}
          cursoId={cursoId}
          onCurso={setCursoId}
          seleccion={seleccion}
          onSeleccion={setSeleccion}
          nombresIniciales={Object.fromEntries(a.asignados.map((x) => [x.usuario_id, x.nombre]))}
        />
      ) : modo === "cancelar" ? (
        <div className="space-y-2 text-sm">
          <p className="font-bold text-foreground">
            {terminadas > 0 ? "¿Cancelar las tareas que faltan?" : "¿Cancelar esta actividad?"}
          </p>
          <p className="text-muted-foreground">
            {terminadas > 0
              ? `${plural(terminadas, "estudiante ya la terminó", "estudiantes ya la terminaron")}, así que la actividad se conserva y sigue en los reportes. ${pendientes === 1 ? "Se cancelará la tarea de quien no la terminó." : `Se cancelarán las ${pendientes} tareas de quienes no la terminaron.`}`
              : "Se cancelarán también las tareas de los estudiantes asignados. El historial se conserva."}
            {a.serie_id && " Esta actividad se repite: puedes cancelar solo esta o también las siguientes."}
          </p>
        </div>
      ) : (
        <div className="space-y-5 text-sm">
          <ul className="space-y-2 text-foreground">
            <li className="flex items-center gap-2.5">
              <PuntoColor color={a.color} className="mx-[3px]" /> {a.tipo}
            </li>
            {/* Prioridad = la elige el docente. Vencida = la calcula el sistema. */}
            <li className="flex flex-wrap items-center gap-2">
              <PrioridadBadge prioridad={a.prioridad} />
              {pendientes > 0 && (a.fecha_fin ?? a.fecha) < hoy() && (
                <span className="flex items-center gap-1 text-[11px] font-bold text-destructive">
                  <AlertTriangle size={12} /> Vencida: {pendientes} sin terminar
                </span>
              )}
            </li>
            <li className="flex items-center gap-2.5">
              <CalendarDays size={16} className="text-muted-foreground" />
              <span className="first-letter:uppercase">{fechaLarga(a.fecha)}</span>
              {a.fecha_fin && a.fecha_fin !== a.fecha && <span>al {fechaCorta(a.fecha_fin)}</span>}
            </li>
            <li className="flex items-center gap-2.5">
              <Clock size={16} className="text-muted-foreground" />
              {a.hora_inicio ? `${a.hora_inicio}${a.hora_fin ? ` – ${a.hora_fin}` : ""}` : "Todo el día"}
              {a.serie_id && (
                <span className="flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-bold text-muted-foreground">
                  <Repeat size={11} /> Se repite
                </span>
              )}
            </li>
            <li className="flex items-center gap-2.5">
              <MapPin size={16} className="shrink-0 text-muted-foreground" />
              <span>
                {a.lote}
                <span className="text-muted-foreground">
                  {" · "}
                  {a.plantas.length === 0
                    ? "todo el lote"
                    : a.plantas.length <= 6
                      ? `plantas ${a.plantas.map((x) => x.codigo_planta).join(", ")}`
                      : `${a.plantas.length} plantas elegidas`}
                </span>
              </span>
            </li>
            <li className="flex items-center gap-2.5 text-muted-foreground">
              {a.app_registro === "SANIDAD" ? (
                <>
                  <ShieldAlert size={16} className="shrink-0" /> Se registra en la app de Sanidad
                </>
              ) : (
                <>
                  <ClipboardList size={16} className="shrink-0" />
                  {a.campos.length
                    ? `Devuelven: ${a.campos.map((c) => (c.unidad ? `${c.etiqueta} (${c.unidad})` : c.etiqueta)).join(", ")}`
                    : "Devuelven la descripción de lo realizado"}
                </>
              )}
            </li>
            {a.recomendacion && (
              <li className="flex items-center gap-2.5 text-muted-foreground">
                <Lightbulb size={16} /> Recomendación: {a.recomendacion}
              </li>
            )}
          </ul>

          {a.observacion && (
            <p className="rounded-lg bg-muted/60 px-3 py-2 text-foreground">{a.observacion}</p>
          )}

          {a.plantas.length > 0 && <MapaDeActividad actividad={a} />}

          <div>
            <h3 className="mb-2 flex items-center gap-2 text-xs font-black text-muted-foreground uppercase">
              <Package size={14} /> Insumos planificados
            </h3>
            {a.insumos.length === 0 ? (
              <p className="text-xs text-muted-foreground">Sin insumos.</p>
            ) : (
              <ul className="space-y-1">
                {a.insumos.map((i) => (
                  <li key={i.insumo_id} className="flex items-center justify-between gap-3">
                    <span>{i.nombre}</span>
                    <span className="flex items-center gap-2 font-semibold tabular-nums">
                      {i.cantidad} {i.unidad}
                      {i.cantidad > i.stock && (
                        <span
                          title={`Hay ${i.stock} ${i.unidad}`}
                          className="flex items-center gap-1 text-[11px] font-bold text-destructive"
                        >
                          <AlertTriangle size={12} /> hay {i.stock}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="mb-2 flex items-center justify-between text-xs font-black text-muted-foreground uppercase">
              <span className="flex items-center gap-2">
                <Users size={14} /> Estudiantes {a.curso && `· ${a.curso}`}
              </span>
              {a.asignados.length > 0 && (
                <span className="normal-case">
                  {terminadas}/{a.asignados.length} terminadas
                </span>
              )}
            </h3>
            {a.asignados.length === 0 ? (
              <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs font-semibold text-foreground">
                Aún no tiene estudiantes asignados.
              </p>
            ) : (
              <ul className="custom-scrollbar max-h-52 divide-y divide-border overflow-y-auto rounded-lg border border-border">
                {a.asignados.map((x) => (
                  <li key={x.tarea_id} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="truncate">{x.nombre}</span>
                    <EstadoBadge estado={x.estado} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          {a.app_registro === "SANIDAD"
            ? a.asignados.length > 0 && <AfectacionesDeActividad id={a.id} />
            : terminadas > 0 && <ResultadosDeActividad id={a.id} />}
          {a.creado_por && (
            <p className="text-[11px] text-muted-foreground">Planificada por {a.creado_por}</p>
          )}
        </div>
      )}
    </Modal>
  );
}

/**
 * Sugerencia del calendario: planificarla o descartarla por este mes. Las
 * reinspecciones no se descartan: desaparecen cuando Sanidad resuelve la afectación.
 */
export function DetalleSugerencia({
  sugerencia,
  onCerrar,
  onPlanificar,
  onCambio,
}: {
  sugerencia: Sugerencia | null;
  onCerrar: () => void;
  onPlanificar: (s: Sugerencia) => void;
  onCambio: (mensaje: string, tipo?: "ok" | "error") => void;
}) {
  const [descartando, setDescartando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);

  if (!sugerencia) return null;
  const s = sugerencia;
  const reinspeccion = s.origen === "REINSPECCION";

  const descartar = async () => {
    setOcupado(true);
    try {
      await agro.descartar(s, motivo.trim() || undefined);
      onCambio("Sugerencia descartada por este mes");
    } catch (e) {
      onCambio(mensajeError(e), "error");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={s.titulo}
      subtitulo={reinspeccion ? `Reinspección en ${s.lote}` : `Sugerencia para ${s.lote}`}
      pie={
        descartando ? (
          <>
            <button type="button" onClick={() => setDescartando(false)} className={claseBotonSecundario}>
              Volver
            </button>
            <button type="button" onClick={descartar} disabled={ocupado} className={claseBoton}>
              {ocupado && <Loader2 size={16} className="animate-spin" />} Descartar este mes
            </button>
          </>
        ) : (
          <>
            {!reinspeccion && (
              <button type="button" onClick={() => setDescartando(true)} className={claseBotonSecundario}>
                Descartar
              </button>
            )}
            <button type="button" onClick={() => onPlanificar(s)} className={claseBoton}>
              Planificar
            </button>
          </>
        )
      }
    >
      {descartando ? (
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-bold">¿Por qué no aplica este mes? (opcional)</span>
          <textarea
            className={cn(claseControl, "h-24 resize-none py-2")}
            value={motivo}
            maxLength={500}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ej.: llovió toda la semana, ya se hizo con otro grupo…"
          />
        </label>
      ) : (
        <div className="space-y-4 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <PrioridadBadge prioridad={s.prioridad} />
            <span className="flex items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
              <PuntoColor color={s.color} className="h-2 w-2" /> {s.tipo}
            </span>
            {s.frecuencia_dias && (
              <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
                Cada {s.frecuencia_dias} días
              </span>
            )}
          </div>
          <p className="text-foreground">{s.descripcion}</p>
          {reinspeccion ? (
            <p className="text-xs text-muted-foreground">
              {s.atrasada ? "Ya pasó la fecha sugerida: conviene hacerla " : "Se sugiere para el "}
              <span className="font-semibold">{s.atrasada ? "hoy" : fechaLarga(s.fecha)}</span>. Se planifica
              sobre la planta {s.codigo_planta}; deja de sugerirse cuando Sanidad registre que se controló o
              que era una falsa alarma. Los días se cambian en Recomendaciones.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Se sugiere para el <span className="font-semibold">{fechaLarga(s.fecha)}</span>
              {s.edad_meses !== null && ` porque la plantación tendrá ${edadTexto(s.edad_meses)}`}.
            </p>
          )}
          {s.fuente && <p className="text-[11px] text-muted-foreground">Fuente: {s.fuente}</p>}
        </div>
      )}
    </Modal>
  );
}
