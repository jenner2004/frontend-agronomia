"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Bug, ClipboardList, Lightbulb, Loader2, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { agro, Catalogos, Planificacion, Planta, Prioridad } from "@/services/agronomia";
import { diferenciaDias, edadTexto, etapaCultivo, sumarDias } from "@/lib/fechas";
import { ElegirPlantas } from "./elegir-plantas";
import { SelectorEstudiantes } from "./selector-estudiantes";
import { Campo, Modal, claseBoton, claseBotonSecundario, claseControl, mensajeError, plural } from "./ui";
import { cn } from "@/lib/utils";

export interface ValoresIniciales {
  fecha?: string;
  hora_inicio?: string;
  lote_id?: number;
  tipo_tarea_id?: number;
  titulo?: string;
  observacion?: string;
  recomendacion_id?: number;
  recomendacion?: string;
  /** Al planificar la reinspección de una afectación de Sanidad, su título. */
  reinspeccion?: string;
  /** Plantas ya elegidas (la reinspección es de una planta). */
  plantas?: number[];
  /** Al planificar desde una sugerencia, la de la recomendación. */
  prioridad?: Prioridad;
}

const PRIORIDADES: { valor: Prioridad; texto: string }[] = [
  { valor: "ALTA", texto: "Alta" },
  { valor: "MEDIA", texto: "Media" },
  { valor: "BAJA", texto: "Baja" },
];

interface FilaInsumo {
  insumo_id: number | "";
  cantidad: string;
}

const sumarHora = (hora: string, horas: number) => {
  const [h, m] = hora.split(":").map(Number);
  return `${String(Math.min(23, h + horas)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

function Seccion({
  numero,
  titulo,
  children,
}: {
  numero: number;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 flex items-center gap-2 text-sm font-black text-foreground">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs text-primary">
          {numero}
        </span>
        {titulo}
      </legend>
      {children}
    </fieldset>
  );
}

/**
 * Nueva actividad (o edición de una existente): qué, dónde, cuándo, qué
 * insumos se gastarán y a quién se asigna. Al editar no se cambian el tipo,
 * el lote ni los estudiantes (eso se hace desde el detalle).
 */
export function FormularioActividad({
  onCerrar,
  catalogos,
  inicial,
  editar,
  onGuardado,
}: {
  onCerrar: () => void;
  catalogos: Catalogos;
  inicial: ValoresIniciales;
  editar?: Planificacion | null;
  onGuardado: (mensaje: string, fecha: string) => void;
}) {
  // Se monta cada vez que se abre (key en el padre): el estado inicial sale de las props.
  const p = editar;
  const horaInicial = p?.hora_inicio ?? inicial.hora_inicio ?? "08:00";
  const [tipoId, setTipoId] = useState<number | "">(p?.tipo_tarea_id ?? inicial.tipo_tarea_id ?? "");
  const [loteId, setLoteId] = useState<number | "">(p?.lote_id ?? inicial.lote_id ?? "");
  const [plantasElegidas, setPlantasElegidas] = useState<number[]>(
    p?.plantas.map((x) => x.id) ?? inicial.plantas ?? [],
  );
  const [plantas, setPlantas] = useState<{ lote: number; lista: Planta[] } | null>(null);
  const [titulo, setTitulo] = useState(p?.titulo ?? inicial.titulo ?? "");
  const [tituloTocado, setTituloTocado] = useState(!!(p?.titulo ?? inicial.titulo));
  const [prioridad, setPrioridad] = useState<Prioridad>(p?.prioridad ?? inicial.prioridad ?? "MEDIA");
  const [fecha, setFecha] = useState(p?.fecha ?? inicial.fecha ?? "");
  const [todoElDia, setTodoElDia] = useState(
    p ? !p.hora_inicio : !inicial.hora_inicio && !!inicial.recomendacion_id,
  );
  const [horaInicio, setHoraInicio] = useState(horaInicial);
  const [horaFin, setHoraFin] = useState(p?.hora_fin ?? sumarHora(horaInicial, 2));
  const [variosDias, setVariosDias] = useState(!!p?.fecha_fin && p.fecha_fin !== p.fecha);
  const [fechaFin, setFechaFin] = useState(p?.fecha_fin ?? "");
  const [repetir, setRepetir] = useState(false);
  const [cadaDias, setCadaDias] = useState("7");
  const [hasta, setHasta] = useState("");
  const [insumos, setInsumos] = useState<FilaInsumo[]>(
    p?.insumos.map((i) => ({ insumo_id: i.insumo_id, cantidad: String(i.cantidad) })) ?? [],
  );
  const [asignarAhora, setAsignarAhora] = useState(true);
  const [cursoId, setCursoId] = useState<number | null>(null);
  const [estudiantes, setEstudiantes] = useState<number[]>([]);
  const [observacion, setObservacion] = useState(p?.observacion ?? inicial.observacion ?? "");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!loteId) return;
    let vigente = true;
    agro
      .plantas(loteId)
      .then((lista) => vigente && setPlantas({ lote: loteId, lista }))
      .catch(() => vigente && setPlantas({ lote: loteId, lista: [] }));
    return () => {
      vigente = false;
    };
  }, [loteId]);
  const plantasDelLote = loteId && plantas?.lote === loteId ? plantas.lista : [];

  const tipo = catalogos.tipos.find((t) => t.id === tipoId);
  const lote = catalogos.lotes.find((l) => l.id === loteId);

  // Título automático («Riego · Lote Norte») mientras el docente no escriba otro.
  const tituloVisible =
    tituloTocado || editar ? titulo : [tipo?.nombre, lote?.nombre_lote].filter(Boolean).join(" · ");

  const repeticiones = useMemo(() => {
    const cada = Number(cadaDias);
    if (!repetir || !fecha || !hasta || !cada || hasta < fecha) return 1;
    return Math.floor(diferenciaDias(fecha, hasta) / cada) + 1;
  }, [repetir, fecha, hasta, cadaDias]);

  const faltantes = insumos
    .map((f) => {
      const insumo = catalogos.insumos.find((i) => i.id === f.insumo_id);
      const total = Number(f.cantidad) * repeticiones;
      return insumo && total > insumo.stock_actual
        ? `${insumo.nombre}: se necesitan ${total} ${insumo.unidad} y hay ${insumo.stock_actual}`
        : null;
    })
    .filter(Boolean);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!tituloVisible.trim() || !fecha || (!editar && (!tipoId || !loteId))) {
      setError("Complete el tipo de actividad, el lote, el título y la fecha");
      return;
    }
    const filas = insumos.filter((f) => f.insumo_id !== "");
    if (filas.some((f) => !(Number(f.cantidad) > 0))) {
      setError("Indique la cantidad de cada insumo");
      return;
    }
    const comun = {
      titulo: tituloVisible.trim(),
      prioridad,
      fecha,
      fecha_fin: variosDias && fechaFin ? fechaFin : null,
      hora_inicio: todoElDia ? null : horaInicio,
      hora_fin: todoElDia ? null : horaFin || null,
      observacion: observacion.trim() || undefined,
      insumos: filas.map((f) => ({ insumo_id: f.insumo_id, cantidad: Number(f.cantidad) })),
      plantas: plantasElegidas,
    };

    setGuardando(true);
    try {
      if (editar) {
        await agro.actualizarPlanificacion(editar.id, comun);
        onGuardado("Actividad actualizada", fecha);
      } else {
        const r = await agro.crearPlanificacion({
          ...comun,
          fecha_fin: comun.fecha_fin ?? undefined,
          hora_inicio: comun.hora_inicio ?? undefined,
          hora_fin: comun.hora_fin ?? undefined,
          tipo_tarea_id: tipoId,
          lote_id: loteId,
          recomendacion_id: inicial.recomendacion_id,
          curso_id: asignarAhora && cursoId ? cursoId : undefined,
          estudiantes: asignarAhora ? estudiantes : [],
          repetir: repetir && hasta ? { cada_dias: Number(cadaDias), hasta } : undefined,
        });
        const asignados = r.planificacion.asignados.length;
        onGuardado(
          `${r.creadas > 1 ? `${r.creadas} actividades creadas` : "Actividad creada"}${
            asignados ? ` y asignada a ${plural(asignados, "estudiante", "estudiantes")}` : " sin asignar"
          }`,
          fecha,
        );
      }
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={editar ? "Editar actividad" : "Nueva actividad"}
      subtitulo={
        editar
          ? `${editar.tipo} · ${editar.lote}`
          : "Planifica la actividad y, si quieres, asígnala de una vez"
      }
      ancho="max-w-2xl"
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Cancelar
          </button>
          <button type="submit" form="form-actividad" disabled={guardando} className={claseBoton}>
            {guardando && <Loader2 size={16} className="animate-spin" />}
            {editar
              ? "Guardar cambios"
              : repeticiones > 1
                ? `Crear ${repeticiones} actividades`
                : "Crear actividad"}
          </button>
        </>
      }
    >
      <form id="form-actividad" onSubmit={enviar} className="space-y-7">
        {inicial.recomendacion && !editar && (
          <p className="flex items-start gap-2 rounded-lg bg-warning/10 px-3 py-2 text-xs font-semibold text-foreground">
            <Lightbulb size={14} className="mt-0.5 shrink-0 text-warning-foreground dark:text-warning" />
            Planificada a partir de la recomendación «{inicial.recomendacion}».
          </p>
        )}
        {inicial.reinspeccion && !editar && (
          <p className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs font-semibold text-foreground">
            <Bug size={14} className="mt-0.5 shrink-0 text-destructive" />
            {inicial.reinspeccion}: la planta tiene una afectación sin resolver. La registra la app de Sanidad
            como seguimiento.
          </p>
        )}

        <Seccion numero={1} titulo="Qué y dónde">
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo etiqueta="Tipo de actividad">
              <select
                className={claseControl}
                value={tipoId}
                disabled={!!editar}
                onChange={(e) => setTipoId(e.target.value ? Number(e.target.value) : "")}
                required
              >
                <option value="">Seleccione…</option>
                {catalogos.tipos.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo
              etiqueta="Lote"
              ayuda={
                lote
                  ? `${etapaCultivo(lote.etapa, lote.edad_meses)}${lote.etapa === "PLANTADO" ? ` · ${edadTexto(lote.edad_meses)}` : ""}${lote.plantas_vivas ? ` · ${plural(lote.plantas_vivas, "planta", "plantas")}` : lote.cantidad_arboles ? ` · ${lote.cantidad_arboles} árboles` : ""}`
                  : undefined
              }
            >
              <select
                className={claseControl}
                value={loteId}
                disabled={!!editar}
                onChange={(e) => {
                  setLoteId(e.target.value ? Number(e.target.value) : "");
                  setPlantasElegidas([]);
                }}
                required
              >
                <option value="">Seleccione…</option>
                {catalogos.lotes.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nombre_lote}
                  </option>
                ))}
              </select>
            </Campo>
          </div>
          <div className="grid gap-3">
            <Campo etiqueta="Título">
              <input
                className={claseControl}
                value={tituloVisible}
                maxLength={150}
                onChange={(e) => {
                  setTitulo(e.target.value);
                  setTituloTocado(true);
                }}
                required
              />
            </Campo>
          </div>
          {loteId !== "" && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-foreground">Plantas</span>
              <ElegirPlantas
                key={loteId}
                plantas={plantasDelLote}
                elegidas={plantasElegidas}
                onCambio={setPlantasElegidas}
                cargando={plantas?.lote !== loteId}
              />
            </div>
          )}
          {tipo && <QueDevuelve tipo={tipo} />}
          {/* No va en <Campo> (un <label>): al tocar el texto se activaría el primer botón. */}
          <div className="flex flex-col gap-1.5">
            <span id="etiqueta-prioridad" className="text-xs font-bold text-foreground">
              Prioridad
            </span>
            <div role="radiogroup" aria-labelledby="etiqueta-prioridad" className="flex gap-2">
              {PRIORIDADES.map((x) => (
                <button
                  key={x.valor}
                  type="button"
                  role="radio"
                  aria-checked={prioridad === x.valor}
                  onClick={() => setPrioridad(x.valor)}
                  className={cn(
                    "flex-1 rounded-lg border px-3 py-2 text-sm font-bold transition-colors",
                    prioridad === x.valor
                      ? x.valor === "ALTA"
                        ? "border-destructive bg-destructive/10 text-destructive"
                        : "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted",
                  )}
                >
                  {x.texto}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-muted-foreground">
              {inicial.recomendacion && !editar
                ? "Tomada de la recomendación; puedes cambiarla"
                : "La eliges tú. Si la actividad se atrasa, el sistema la marca aparte como vencida"}
            </span>
          </div>
        </Seccion>

        <Seccion numero={2} titulo="Cuándo">
          <div className="grid gap-3 sm:grid-cols-3">
            <Campo etiqueta="Fecha">
              <input
                type="date"
                className={claseControl}
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                required
              />
            </Campo>
            <Campo etiqueta="Hora de inicio">
              <input
                type="time"
                className={claseControl}
                value={horaInicio}
                disabled={todoElDia}
                onChange={(e) => {
                  const nueva = e.target.value;
                  if (nueva && horaFin <= nueva) setHoraFin(sumarHora(nueva, 2));
                  setHoraInicio(nueva);
                }}
              />
            </Campo>
            <Campo etiqueta="Hora de fin">
              <input
                type="time"
                className={claseControl}
                value={horaFin}
                disabled={todoElDia}
                onChange={(e) => setHoraFin(e.target.value)}
              />
            </Campo>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={todoElDia}
                onChange={(e) => setTodoElDia(e.target.checked)}
                className="accent-primary"
              />
              Todo el día
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={variosDias}
                onChange={(e) => {
                  setVariosDias(e.target.checked);
                  if (e.target.checked && !fechaFin && fecha) setFechaFin(sumarDias(fecha, 1));
                }}
                className="accent-primary"
              />
              Dura varios días
            </label>
            {!editar && (
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={repetir}
                  onChange={(e) => setRepetir(e.target.checked)}
                  className="accent-primary"
                />
                Repetir
              </label>
            )}
          </div>
          {variosDias && (
            <Campo etiqueta="Termina el" className="sm:w-1/3">
              <input
                type="date"
                className={claseControl}
                value={fechaFin}
                min={fecha}
                onChange={(e) => setFechaFin(e.target.value)}
              />
            </Campo>
          )}
          {repetir && !editar && (
            <div className="grid gap-3 rounded-lg bg-muted/50 p-3 sm:grid-cols-3">
              <Campo etiqueta="Cada (días)">
                <input
                  type="number"
                  min={1}
                  max={365}
                  className={claseControl}
                  value={cadaDias}
                  onChange={(e) => setCadaDias(e.target.value)}
                />
              </Campo>
              <Campo etiqueta="Hasta">
                <input
                  type="date"
                  className={claseControl}
                  value={hasta}
                  min={fecha}
                  onChange={(e) => setHasta(e.target.value)}
                />
              </Campo>
              <p className="self-end pb-2 text-xs font-semibold text-muted-foreground">
                {repeticiones > 1 ? `Se crearán ${repeticiones} actividades` : "Elija hasta cuándo se repite"}
              </p>
            </div>
          )}
        </Seccion>

        <Seccion numero={3} titulo="Insumos a utilizar">
          {!tipo?.consume_insumos && !insumos.length && (
            <p className="text-xs text-muted-foreground">
              Este tipo de actividad normalmente no consume insumos. Puedes agregarlos si hace falta.
            </p>
          )}
          {insumos.map((f, i) => {
            const insumo = catalogos.insumos.find((x) => x.id === f.insumo_id);
            return (
              <div key={i} className="flex items-end gap-2">
                <Campo etiqueta={i === 0 ? "Insumo" : ""} className="flex-1">
                  <select
                    className={claseControl}
                    value={f.insumo_id}
                    onChange={(e) =>
                      setInsumos(
                        insumos.map((x, j) =>
                          j === i ? { ...x, insumo_id: e.target.value ? Number(e.target.value) : "" } : x,
                        ),
                      )
                    }
                  >
                    <option value="">Seleccione…</option>
                    {catalogos.insumos.map((x) => (
                      <option
                        key={x.id}
                        value={x.id}
                        disabled={insumos.some((o, j) => j !== i && o.insumo_id === x.id)}
                      >
                        {x.nombre} (hay {x.stock_actual} {x.unidad})
                      </option>
                    ))}
                  </select>
                </Campo>
                <Campo
                  etiqueta={i === 0 ? `Cantidad${repeticiones > 1 ? " por actividad" : ""}` : ""}
                  className="w-36"
                >
                  <div className="relative">
                    <input
                      type="number"
                      min={0.01}
                      step="0.01"
                      required={f.insumo_id !== ""}
                      className={cn(claseControl, "pr-12")}
                      value={f.cantidad}
                      onChange={(e) =>
                        setInsumos(insumos.map((x, j) => (j === i ? { ...x, cantidad: e.target.value } : x)))
                      }
                    />
                    <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">
                      {insumo?.unidad}
                    </span>
                  </div>
                </Campo>
                <button
                  type="button"
                  onClick={() => setInsumos(insumos.filter((_, j) => j !== i))}
                  aria-label="Quitar insumo"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}
          {catalogos.insumos.length ? (
            <button
              type="button"
              onClick={() => setInsumos([...insumos, { insumo_id: "", cantidad: "" }])}
              className="flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              <Plus size={14} /> Agregar insumo
            </button>
          ) : (
            <p className="text-xs text-muted-foreground">
              No hay insumos registrados. Agrégalos en el apartado Insumos.
            </p>
          )}
          {faltantes.length > 0 && (
            <p className="flex items-start gap-2 rounded-lg bg-warning/10 px-3 py-2 text-xs font-semibold text-foreground">
              <AlertTriangle
                size={14}
                className="mt-0.5 shrink-0 text-warning-foreground dark:text-warning"
              />
              Stock insuficiente: {faltantes.join("; ")}. Puedes planificar igual y registrar la compra antes.
            </p>
          )}
        </Seccion>

        {!editar && (
          <Seccion numero={4} titulo="Asignar estudiantes">
            <div className="flex gap-2">
              {[true, false].map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  onClick={() => setAsignarAhora(v)}
                  className={`flex-1 rounded-lg border px-3 py-2 text-sm font-bold transition-colors ${
                    asignarAhora === v
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {v ? "Asignar ahora" : "Asignar después"}
                </button>
              ))}
            </div>
            {asignarAhora ? (
              <SelectorEstudiantes
                cursos={catalogos.cursos}
                cursoId={cursoId}
                onCurso={setCursoId}
                seleccion={estudiantes}
                onSeleccion={setEstudiantes}
              />
            ) : (
              <p className="text-xs text-muted-foreground">
                La actividad quedará en el calendario como «sin asignar» y aparecerá en las alertas del
                inicio.
              </p>
            )}
          </Seccion>
        )}

        <Campo etiqueta="Indicaciones para los estudiantes (opcional)">
          <textarea
            className={cn(claseControl, "h-20 resize-none py-2")}
            value={observacion}
            maxLength={2000}
            onChange={(e) => setObservacion(e.target.value)}
          />
        </Campo>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive"
          >
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

/** Lo que el estudiante registrará al terminar, según el tipo de actividad. */
function QueDevuelve({ tipo }: { tipo: Catalogos["tipos"][number] }) {
  if (tipo.app_registro === "SANIDAD") {
    return (
      <p className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs font-semibold text-foreground">
        <ShieldAlert size={14} className="mt-0.5 shrink-0 text-destructive" />
        Se registra en la app de Sanidad: el estudiante anota en cada planta las plagas o enfermedades que encuentre.
      </p>
    );
  }
  return (
    <div className="rounded-lg bg-muted/50 px-3 py-2 text-xs">
      <p className="mb-1 flex items-center gap-2 font-bold text-foreground">
        <ClipboardList size={14} className="shrink-0 text-primary" />
        Al terminar, el estudiante registrará en la app de Producción:
      </p>
      {tipo.campos.length ? (
        <ul className="ml-6 list-disc space-y-0.5 text-muted-foreground">
          {tipo.campos.map((c) => (
            <li key={c.campo}>
              {c.etiqueta}
              {c.unidad ? ` (${c.unidad})` : ""}
              {c.obligatorio ? "" : " · opcional"}
            </li>
          ))}
        </ul>
      ) : (
        <p className="ml-6 text-muted-foreground">Solo la descripción de lo realizado.</p>
      )}
      {tipo.consume_insumos && <p className="mt-1 ml-6 text-muted-foreground">y los insumos que usó.</p>}
    </div>
  );
}
