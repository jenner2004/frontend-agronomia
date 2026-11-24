"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  MapPin,
  Package,
  RotateCcw,
  Sprout,
  XCircle,
} from "lucide-react";
import { agro, EstadoRegistro, Resultado } from "@/services/agronomia";
import { fechaCorta } from "@/lib/fechas";
import { FotosTarea } from "./fotos-evidencia";
import { cn } from "@/lib/utils";
import {
  Cargando,
  ErrorCarga,
  PuntoColor,
  Vacio,
  claseBoton,
  claseBotonSecundario,
  claseControl,
  mensajeError,
  useAvisos,
  useCarga,
} from "./ui";

const ESTADOS: { valor: EstadoRegistro; texto: string; estilo: string }[] = [
  { valor: "REGISTRADO", texto: "Por revisar", estilo: "bg-warning/15 text-warning-foreground dark:text-warning" },
  { valor: "VALIDADO", texto: "Validado", estilo: "bg-success/20 text-primary" },
  { valor: "ANULADO", texto: "Anulado", estilo: "bg-destructive/10 text-destructive" },
];

export function EstadoRegistroBadge({ estado }: { estado: EstadoRegistro }) {
  const e = ESTADOS.find((x) => x.valor === estado)!;
  return <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${e.estilo}`}>{e.texto}</span>;
}

const valorTexto = (v: string | number, campo: string) =>
  typeof v === "number"
    ? v.toLocaleString("es-EC")
    : campo.startsWith("fecha")
      ? fechaCorta(v, true)
      : v;

/**
 * Un resultado devuelto: los datos con su etiqueta, lo que falta y los
 * botones para validarlo, anularlo (con motivo) o devolverlo a revisión.
 * Con `compacta` (dentro del detalle de una actividad) no repite la actividad.
 * Con `sinFotos` no muestra las fotos de la tarea (ya las muestra su grupo).
 */
export function TarjetaResultado({
  r,
  onCambio,
  compacta,
  sinFotos,
}: {
  r: Resultado;
  onCambio: (r: Resultado, mensaje: string) => void;
  compacta?: boolean;
  sinFotos?: boolean;
}) {
  const [anulando, setAnulando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Sin etiqueta = el backend devolvió el nombre de la columna como etiqueta.
  const conEtiqueta = r.datos.filter((d) => d.etiqueta !== d.campo);
  const sinEtiqueta = r.datos.filter((d) => d.etiqueta === d.campo);

  const cambiar = async (estado: EstadoRegistro, mensaje: string) => {
    setOcupado(true);
    setError(null);
    try {
      const nuevo = await agro.validarRegistro(r.id, estado, estado === "ANULADO" ? motivo.trim() : undefined);
      setAnulando(false);
      setMotivo("");
      onCambio(nuevo, mensaje);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <article className="space-y-3 rounded-2xl border border-border bg-card p-4 text-sm">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          {compacta ? (
            <p className="font-bold text-foreground">
              {r.codigo_planta ? (
                <>
                  <Sprout size={13} className="mr-1 inline text-primary" />
                  Planta {r.codigo_planta}
                </>
              ) : (
                r.estudiante
              )}
            </p>
          ) : (
            <>
              <p className="flex items-center gap-2 font-bold text-foreground">
                <PuntoColor color={r.color} /> {r.titulo ?? r.tipo}
              </p>
              <p className="text-xs text-muted-foreground">
                {r.estudiante} · <MapPin size={11} className="inline" /> {r.lote}
                {r.codigo_planta && ` · planta ${r.codigo_planta}`}
                {!r.codigo_planta &&
                  r.plantas.length > 0 &&
                  ` · ${r.plantas.length <= 3 ? r.plantas.map((p) => p.codigo_planta).join(", ") : `${r.plantas.length} plantas`}`}
              </p>
            </>
          )}
          <p className="text-[11px] text-muted-foreground">
            {r.fecha_finalizacion
              ? `Terminada el ${fechaCorta(r.fecha_finalizacion, true)}`
              : r.estado_tarea === "FINALIZADA"
                ? "Terminada (sin fecha registrada)"
                : "La tarea aún no está marcada como terminada"}
            {r.fecha_fin && ` · límite ${fechaCorta(r.fecha_fin, true)}`}
          </p>
        </div>
        <EstadoRegistroBadge estado={r.estado} />
      </header>

      {conEtiqueta.length > 0 ? (
        <dl className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
          {conEtiqueta.map((d) => (
            <div key={d.campo} className="flex items-baseline justify-between gap-3 border-b border-dashed border-border pb-1">
              <dt className="text-xs text-muted-foreground">{d.etiqueta}</dt>
              <dd className="font-bold text-foreground tabular-nums">
                {valorTexto(d.valor, d.campo)}
                {d.unidad && <span className="ml-1 text-xs font-semibold text-muted-foreground">{d.unidad}</span>}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-xs text-muted-foreground">No registró datos con nombre para este tipo de actividad.</p>
      )}
      {sinEtiqueta.length > 0 && (
        <p
          className="text-[11px] text-muted-foreground"
          title="La app guardó estas columnas, pero el tipo de actividad no dice qué significan"
        >
          Sin etiqueta: {sinEtiqueta.map((d) => `${d.campo} = ${valorTexto(d.valor, d.campo)}`).join(" · ")}
        </p>
      )}
      {r.descripcion && <p className="rounded-lg bg-muted/60 px-3 py-2 text-foreground">{r.descripcion}</p>}
      {r.insumos.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <Package size={13} />
          {r.insumos.map((i) => (
            <span key={i.nombre}>
              {i.nombre}: <b className="text-foreground">{i.usado.toLocaleString("es-EC")}</b> {i.unidad}
            </span>
          ))}
        </p>
      )}
      {!sinFotos && (
        <FotosTarea
          evidencia={r.evidencia}
          onTareaReabierta={() =>
            onCambio({ ...r, estado_tarea: "EN_PROCESO", fecha_finalizacion: null }, "Foto ocultada: la tarea volvió a «En proceso»")
          }
        />
      )}
      {r.faltan.length > 0 && (
        <p className="flex items-start gap-2 rounded-lg bg-warning/10 px-3 py-2 text-xs font-semibold text-foreground">
          <AlertTriangle size={14} className="mt-0.5 shrink-0 text-warning-foreground dark:text-warning" />
          Falta: {r.faltan.join(", ")}
        </p>
      )}
      {r.estado !== "REGISTRADO" && r.ultima_revision && (
        <p className="text-[11px] text-muted-foreground">{r.ultima_revision}</p>
      )}

      {anulando ? (
        <div className="space-y-2">
          <textarea
            className={cn(claseControl, "h-auto min-h-16 py-2")}
            placeholder="Motivo (lo verá el estudiante): datos incompletos, valores imposibles…"
            value={motivo}
            maxLength={500}
            onChange={(e) => setMotivo(e.target.value)}
            autoFocus
          />
          <p className="text-[11px] text-muted-foreground">
            Si la tarea estaba finalizada, vuelve a «En proceso» para que el estudiante la corrija.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={claseBotonSecundario} onClick={() => setAnulando(false)}>
              No anular
            </button>
            <button
              type="button"
              disabled={ocupado || motivo.trim().length < 3}
              className={cn(claseBoton, "bg-destructive hover:bg-destructive/90")}
              onClick={() => cambiar("ANULADO", "Registro anulado")}
            >
              {ocupado && <Loader2 size={14} className="animate-spin" />} Anular registro
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap justify-end gap-2">
          {r.estado === "REGISTRADO" ? (
            <>
              <button type="button" className={claseBotonSecundario} disabled={ocupado} onClick={() => setAnulando(true)}>
                <XCircle size={15} /> Anular
              </button>
              <button
                type="button"
                className={claseBoton}
                disabled={ocupado}
                onClick={() => cambiar("VALIDADO", "Registro validado")}
              >
                {ocupado ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />} Validar
              </button>
            </>
          ) : (
            <button
              type="button"
              className={claseBotonSecundario}
              disabled={ocupado}
              onClick={() => cambiar("REGISTRADO", "Registro devuelto a revisión")}
            >
              <RotateCcw size={15} /> Devolver a revisión
            </button>
          )}
        </div>
      )}
      {error && <p className="text-xs font-semibold text-destructive">{error}</p>}
    </article>
  );
}

/** Los registros de una misma tarea, juntos (uno por planta). */
export function agruparPorTarea(lista: Resultado[]) {
  const grupos = new Map<number, Resultado[]>();
  for (const r of lista) grupos.set(r.tarea_id, [...(grupos.get(r.tarea_id) ?? []), r]);
  return [...grupos.values()];
}

/**
 * Una tarea con varios registros (uno por planta): encabezado de la tarea, botón
 * para validar todos los que esperan revisión y la tarjeta de cada planta.
 * Con un solo registro se muestra solo su tarjeta.
 */
export function GrupoResultados({
  registros,
  onCambio,
  compacta,
}: {
  registros: Resultado[];
  onCambio: (cambiados: Resultado[], mensaje: string) => void;
  compacta?: boolean;
}) {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const r = registros[0];
  if (registros.length === 1) {
    return <TarjetaResultado r={r} compacta={compacta} onCambio={(n, m) => onCambio([n], m)} />;
  }
  const porRevisar = registros.filter((x) => x.estado === "REGISTRADO").length;

  const validarTodos = async () => {
    setOcupado(true);
    setError(null);
    try {
      const cambiados = await agro.validarTarea(r.tarea_id, "VALIDADO");
      onCambio(cambiados, `${cambiados.length} registros validados`);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <section className="space-y-2 rounded-2xl border border-border bg-muted/30 p-3 lg:col-span-2">
      <header className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-bold text-foreground">
            {!compacta && <PuntoColor color={r.color} />} {compacta ? r.estudiante : (r.titulo ?? r.tipo)}
          </p>
          <p className="text-xs text-muted-foreground">
            {!compacta && (
              <>
                {r.estudiante} · <MapPin size={11} className="inline" /> {r.lote} ·{" "}
              </>
            )}
            {registros.length} plantas registradas
            {porRevisar > 0 && ` · ${porRevisar} por revisar`}
          </p>
        </div>
        {porRevisar > 1 && (
          <button type="button" className={claseBoton} disabled={ocupado} onClick={validarTodos}>
            {ocupado ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />} Validar los{" "}
            {porRevisar}
          </button>
        )}
      </header>
      {error && <p className="px-1 text-xs font-semibold text-destructive">{error}</p>}
      <div className="px-1">
        <FotosTarea
          evidencia={r.evidencia}
          onTareaReabierta={() =>
            onCambio(
              registros.map((x) => ({ ...x, estado_tarea: "EN_PROCESO" as const, fecha_finalizacion: null })),
              "Foto ocultada: la tarea volvió a «En proceso»",
            )
          }
        />
      </div>
      <div className="grid gap-2 lg:grid-cols-2">
        {registros.map((x) => (
          <TarjetaResultado key={x.id} r={x} compacta sinFotos onCambio={(n, m) => onCambio([n], m)} />
        ))}
      </div>
    </section>
  );
}

/** Pantalla «Resultados»: lo que devolvieron los estudiantes, para validarlo o anularlo. */
export function Resultados() {
  const [estado, setEstado] = useState<EstadoRegistro | "TODOS">("REGISTRADO");
  const [loteId, setLoteId] = useState<number | "">("");
  const { datos, error, cargando, recargar } = useCarga(() => agro.resultados(), []);
  const { mostrar, nodo } = useAvisos();
  const [cambios, setCambios] = useState<Record<number, Resultado>>({});

  if (error && !datos) return <ErrorCarga mensaje={error} onReintentar={recargar} />;
  if (cargando && !datos) return <Cargando />;

  const todos = (datos ?? []).map((r) => cambios[r.id] ?? r);
  const lotes = [...new Map(todos.map((r) => [r.lote_id, r.lote])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const delLote = todos.filter((r) => !loteId || r.lote_id === loteId);
  const visibles = delLote.filter((r) => estado === "TODOS" || r.estado === estado);
  const cuenta = (e: EstadoRegistro) => delLote.filter((r) => r.estado === e).length;

  return (
    <div className="space-y-4">
      {nodo}
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" className="flex flex-wrap gap-1 rounded-xl bg-muted p-1">
          {[...ESTADOS, { valor: "TODOS" as const, texto: "Todos" }].map((x) => (
            <button
              key={x.valor}
              type="button"
              role="tab"
              aria-selected={estado === x.valor}
              onClick={() => setEstado(x.valor)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-bold transition-colors",
                estado === x.valor ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {x.texto} ({x.valor === "TODOS" ? delLote.length : cuenta(x.valor)})
            </button>
          ))}
        </div>
        <select
          className={cn(claseControl, "w-auto")}
          value={loteId}
          onChange={(e) => setLoteId(e.target.value ? Number(e.target.value) : "")}
          aria-label="Filtrar por lote"
        >
          <option value="">Todos los lotes</option>
          {lotes.map(([id, nombre]) => (
            <option key={id} value={id}>
              {nombre}
            </option>
          ))}
        </select>
      </div>

      {visibles.length === 0 ? (
        <Vacio
          icono={<ClipboardCheck size={22} />}
          titulo={estado === "REGISTRADO" ? "Nada por revisar" : "Sin resultados"}
          texto={
            estado === "REGISTRADO"
              ? "Cuando un estudiante termine una tarea y registre sus datos en la app de Producción, aparecerá aquí para que lo valides."
              : "No hay registros con este estado."
          }
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {agruparPorTarea(visibles).map((g) => (
            <GrupoResultados
              key={g[0].tarea_id}
              registros={g}
              onCambio={(cambiados, mensaje) => {
                setCambios((c) => ({ ...c, ...Object.fromEntries(cambiados.map((n) => [n.id, n])) }));
                mostrar(mensaje);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
