"use client";

import { FormEvent, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Archive,
  Grid3x3,
  LandPlot,
  Loader2,
  Pencil,
  Plus,
  Ruler,
  Sprout,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { agro, DetalleTerreno as Detalle, Lote, Rectangulo, Terreno } from "@/services/agronomia";
import { edadTexto, etapaCultivo, fechaCorta, hoy } from "@/lib/fechas";
import { arbolesDe, colorLote, hectareas, repartirCuadricula, textoRectangulo } from "@/lib/terrenos";
import { DetalleDeLote, FormularioLote, Lotes } from "./lotes";
import { LeyendaMapa, MapaTerreno } from "./mapa-terreno";
import {
  Cargando,
  Campo,
  ErrorCarga,
  Modal,
  Vacio,
  claseBoton,
  claseBotonSecundario,
  claseControl,
  mensajeError,
  useAvisos,
  useCarga,
  plural,
} from "./ui";
import { cn } from "@/lib/utils";

const medidaTexto = (t: Pick<Terreno, "columnas" | "filas" | "distancia_plantas_m" | "distancia_filas_m">) => {
  const largo = t.columnas * t.distancia_plantas_m,
    ancho = t.filas * t.distancia_filas_m;
  return `${t.filas} filas × ${t.columnas} columnas ·${t.distancia_plantas_m}×${t.distancia_filas_m} m · ${largo} × ${ancho} m · ${hectareas(t.columnas * t.filas, t.distancia_plantas_m, t.distancia_filas_m)} ha`;
};

// ------------------------------------------------------------------ formularios

function FormularioTerreno({
  terreno,
  onCerrar,
  onGuardado,
}: {
  terreno: Terreno | null;
  onCerrar: () => void;
  onGuardado: (d: Detalle) => void;
}) {
  const [f, setF] = useState({
    codigo: terreno?.codigo ?? "",
    nombre: terreno?.nombre ?? "",
    ubicacion: terreno?.ubicacion ?? "",
    columnas: String(terreno?.columnas ?? 12),
    filas: String(terreno?.filas ?? 8),
    distancia_plantas_m: String(terreno?.distancia_plantas_m ?? 5),
    distancia_filas_m: String(terreno?.distancia_filas_m ?? 5),
    observacion: terreno?.observacion ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [errorCodigo, setErrorCodigo] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  // Con lotes, el código ya está en los de sus lotes y plantas (T001-L1-F02C03): no se cambia.
  const codigoFijo = !!terreno && terreno.lotes_activos > 0;
  // Terreno nuevo: se propone el siguiente código libre (se puede cambiar).
  useEffect(() => {
    if (terreno) return;
    let vivo = true;
    agro
      .siguienteCodigoTerreno()
      .then(({ codigo }) => vivo && setF((x) => (x.codigo ? x : { ...x, codigo })))
      .catch(() => {}); // sin propuesta: el backend lo asigna si se deja vacío
    return () => {
      vivo = false;
    };
  }, [terreno]);
  const cambiar = (c: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setF({ ...f, [c]: e.target.value });
    if (c === "codigo") setErrorCodigo(null);
  };
  const n = {
    columnas: Number(f.columnas) || 0,
    filas: Number(f.filas) || 0,
    distancia_plantas_m: Number(f.distancia_plantas_m) || 0,
    distancia_filas_m: Number(f.distancia_filas_m) || 0,
  };
  const valido = n.columnas > 0 && n.filas > 0 && n.distancia_plantas_m > 0 && n.distancia_filas_m > 0;
  const porHa = valido ? Math.round(10_000 / (n.distancia_plantas_m * n.distancia_filas_m)) : 0;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    try {
      onGuardado(
        await agro.guardarTerreno(
          { ...f, ...n, ubicacion: f.ubicacion || undefined, observacion: f.observacion || undefined },
          terreno?.id,
        ),
      );
    } catch (err) {
      const m = mensajeError(err);
      setError(m);
      if (/código/i.test(m)) setErrorCodigo(m);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={terreno ? `Editar ${terreno.nombre}` : "Nuevo terreno"}
      subtitulo="El terreno es una cuadrícula de árboles; después se reparte en lotes"
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Cancelar
          </button>
          <button type="submit" form="form-terreno" disabled={guardando} className={claseBoton}>
            {guardando && <Loader2 size={16} className="animate-spin" />}{" "}
            {terreno ? "Guardar cambios" : "Registrar terreno"}
          </button>
        </>
      }
    >
      <form id="form-terreno" onSubmit={enviar} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Campo
            etiqueta="Código"
            error={errorCodigo}
            ayuda={
              codigoFijo
                ? "No se cambia: sus lotes y plantas ya llevan este código."
                : terreno
                  ? undefined
                  : "Se propone el siguiente; puede cambiarlo."
            }
          >
            <input
              className={claseControl}
              value={f.codigo}
              onChange={cambiar("codigo")}
              maxLength={20}
              disabled={codigoFijo}
              placeholder="Automático"
            />
          </Campo>
          <Campo etiqueta="Nombre" className="sm:col-span-2">
            <input className={claseControl} value={f.nombre} onChange={cambiar("nombre")} maxLength={100} required placeholder="Terreno El Carmen" />
          </Campo>
          <Campo etiqueta="Ubicación" className="sm:col-span-3">
            <input className={claseControl} value={f.ubicacion} onChange={cambiar("ubicacion")} maxLength={150} placeholder="Campus El Carmen" />
          </Campo>
        </div>
        <div className="space-y-3 rounded-xl bg-muted/50 p-4">
          <p className="flex items-center gap-2 text-xs font-bold text-foreground">
            <Grid3x3 size={14} /> Cuadrícula y marco de plantación
          </p>
          <div className="grid gap-3 sm:grid-cols-4">
            <Campo etiqueta="Filas">
              <input type="number" min={1} max={200} className={claseControl} value={f.filas} onChange={cambiar("filas")} required />
            </Campo>
            <Campo etiqueta="Columnas" ayuda="Árboles en cada fila">
              <input type="number" min={1} max={200} className={claseControl} value={f.columnas} onChange={cambiar("columnas")} required />
            </Campo>
            <Campo etiqueta="Entre plantas (m)">
              <input type="number" min={0.5} max={20} step="0.5" className={claseControl} value={f.distancia_plantas_m} onChange={cambiar("distancia_plantas_m")} required />
            </Campo>
            <Campo etiqueta="Entre filas (m)">
              <input type="number" min={0.5} max={20} step="0.5" className={claseControl} value={f.distancia_filas_m} onChange={cambiar("distancia_filas_m")} required />
            </Campo>
          </div>
          {valido && (
            <p className="text-xs text-foreground">
              <b>{n.columnas * n.filas} árboles</b> · {n.columnas * n.distancia_plantas_m} ×{" "}
              {n.filas * n.distancia_filas_m} m ·{" "}
              {hectareas(n.columnas * n.filas, n.distancia_plantas_m, n.distancia_filas_m)} ha · {porHa} árboles por
              hectárea
            </p>
          )}
          <p className="text-[11px] text-muted-foreground">
            Referencia para guanábana: 5 × 5 m (≈ 400 árboles/ha) o 6 × 6 m (≈ 278/ha). Confírmalo con el tutor o un
            agrónomo para tu zona.
          </p>
        </div>
        {/* La edad es de cada lote (pueden sembrarse en fechas distintas): aquí no se pide. */}
        <p className="flex gap-2 rounded-xl border border-border bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground">
          <Sprout size={16} className="mt-px shrink-0 text-primary" />
          <span>
            La <b className="text-foreground">edad o fecha de siembra</b> no va en el terreno sino en cada lote, porque
            pueden sembrarse en fechas distintas. Se indica al pulsar{" "}
            <b className="text-foreground">«Repartir en lotes»</b> y después se cambia con «Editar» en cada lote.
          </span>
        </p>
        <Campo etiqueta="Observación (opcional)">
          <textarea className={cn(claseControl, "h-16 resize-none py-2")} value={f.observacion} onChange={cambiar("observacion")} maxLength={2000} />
        </Campo>
        {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">{error}</p>}
      </form>
    </Modal>
  );
}

/** Reparte un terreno vacío en N lotes, con vista previa. */
function RepartirTerreno({
  terreno,
  onCerrar,
  onHecho,
}: {
  terreno: Terreno;
  onCerrar: () => void;
  onHecho: (d: Detalle) => void;
}) {
  const [n, setN] = useState("4");
  const [plantado, setPlantado] = useState(true);
  const [modo, setModo] = useState<"fecha" | "edad">("fecha");
  const [fecha, setFecha] = useState("");
  const [anios, setAnios] = useState("");
  const [meses, setMeses] = useState("");
  const [variedad, setVariedad] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errorEdad, setErrorEdad] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const bloques =
    Number(n) > 0
      ? repartirCuadricula(terreno.columnas, terreno.filas, Number(n), terreno.distancia_plantas_m, terreno.distancia_filas_m)
      : null;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (plantado && modo === "edad" && !anios && !meses) {
      setErrorEdad("Indique los años o los meses");
      return setError("Indique la edad de la plantación");
    }
    setOcupado(true);
    try {
      onHecho(
        await agro.repartirTerreno(terreno.id, {
          lotes: Number(n),
          etapa: plantado ? "PLANTADO" : "PREPARACION_TERRENO",
          fecha_siembra: plantado && modo === "fecha" ? fecha : undefined,
          edad_anios: plantado && modo === "edad" ? Number(anios || 0) : undefined,
          edad_meses: plantado && modo === "edad" ? Number(meses || 0) : undefined,
          variedad: variedad || undefined,
        }),
      );
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={`Repartir ${terreno.nombre}`}
      subtitulo={medidaTexto(terreno)}
      ancho="max-w-2xl"
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Cancelar
          </button>
          <button type="submit" form="form-repartir" disabled={ocupado || !bloques} className={claseBoton}>
            {ocupado && <Loader2 size={16} className="animate-spin" />} Crear {bloques?.length ?? 0} lotes
          </button>
        </>
      }
    >
      <form id="form-repartir" onSubmit={enviar} className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <Campo etiqueta="Número de lotes" className="w-32">
            <input type="number" min={1} max={50} className={claseControl} value={n} onChange={(e) => setN(e.target.value)} required />
          </Campo>
          <p className="pb-2 text-xs text-muted-foreground">
            {bloques
              ? `${bloques.length} lotes de unos ${Math.round((terreno.columnas * terreno.filas) / bloques.length)} árboles`
              : "No se puede repartir en ese número de lotes"}
          </p>
        </div>
        {bloques && (
          <MapaTerreno
            columnas={terreno.columnas}
            filas={terreno.filas}
            lotes={bloques.map((b, i) => ({ id: i + 1, nombre: `Lote ${i + 1} · ${arbolesDe(b)} árboles`, color: colorLote(i), sinPlantas: !plantado, ...b }))}
          />
        )}
        <div className="grid grid-cols-2 gap-2">
          {[true, false].map((v) => (
            <button
              key={String(v)}
              type="button"
              onClick={() => setPlantado(v)}
              className={`rounded-xl border p-3 text-left text-sm font-bold transition-colors ${plantado === v ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
            >
              {v ? "Ya está plantado: crear sus plantas" : "Se prepara el terreno"}
            </button>
          ))}
        </div>
        {plantado && (
          <div className="space-y-3 rounded-xl bg-muted/50 p-4">
            <div className="flex gap-4 text-sm">
              {(["fecha", "edad"] as const).map((m) => (
                <label key={m} className="flex items-center gap-2">
                  <input type="radio" name="modo-rep" checked={modo === m} onChange={() => setModo(m)} className="accent-primary" />
                  {m === "fecha" ? "Conozco la fecha de siembra" : "Solo sé su edad"}
                </label>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {modo === "fecha" ? (
                <Campo etiqueta="Fecha de siembra">
                  <input type="date" max={hoy()} className={claseControl} value={fecha} onChange={(e) => setFecha(e.target.value)} required />
                </Campo>
              ) : (
                <>
                  <Campo etiqueta="Años" error={errorEdad}>
                    <input type="number" min={0} max={80} className={claseControl} value={anios} onChange={(e) => { setAnios(e.target.value); setErrorEdad(null); }} />
                  </Campo>
                  <Campo etiqueta="Meses">
                    <input type="number" min={0} max={11} className={claseControl} value={meses} onChange={(e) => { setMeses(e.target.value); setErrorEdad(null); }} />
                  </Campo>
                </>
              )}
              <Campo etiqueta="Variedad (opcional)">
                <input className={claseControl} value={variedad} onChange={(e) => setVariedad(e.target.value)} maxLength={60} />
              </Campo>
            </div>
          </div>
        )}
        {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">{error}</p>}
      </form>
    </Modal>
  );
}

function RetirarTerreno({ terreno, onCerrar, onHecho }: { terreno: Terreno; onCerrar: () => void; onHecho: () => void }) {
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const retirar = async () => {
    setOcupado(true);
    setError(null);
    try {
      await agro.retirarTerreno(terreno.id, motivo.trim());
      onHecho();
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={`Retirar ${terreno.nombre}`}
      subtitulo="Para terrenos que ya cumplieron su vida útil"
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Volver
          </button>
          <button
            type="button"
            onClick={retirar}
            disabled={ocupado || motivo.trim().length < 3}
            className={`${claseBoton} bg-destructive text-destructive-foreground`}
          >
            {ocupado && <Loader2 size={16} className="animate-spin" />} Retirar terreno
          </button>
        </>
      }
    >
      <div className="space-y-3 text-sm">
        <p className="flex items-start gap-2 rounded-lg bg-warning/10 px-3 py-2 text-xs font-semibold text-foreground">
          <TriangleAlert size={14} className="mt-0.5 shrink-0" />
          Sus {terreno.lotes_activos} lotes se retiran: se cancelan sus actividades y tareas pendientes y sus plantas
          quedan inactivas. El historial se conserva y el terreno se puede seguir consultando en «ver retirados».
        </p>
        <Campo etiqueta="Motivo">
          <textarea
            className={cn(claseControl, "h-20 resize-none py-2")}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            maxLength={500}
            placeholder="Plantación agotada, se renueva el terreno…"
          />
        </Campo>
        {error && <p className="text-sm font-semibold text-destructive">{error}</p>}
      </div>
    </Modal>
  );
}

// ------------------------------------------------------------------ vista de un terreno

function VistaTerreno({ id, onVolver, onCambio }: { id: number; onVolver: () => void; onCambio: () => void }) {
  const { datos, error, recargar } = useCarga<Detalle>(() => agro.terreno(id), [id]);
  const [modal, setModal] = useState<"editar" | "repartir" | "retirar" | null>(null);
  const [nuevo, setNuevo] = useState<Rectangulo | null>(null);
  const [lote, setLote] = useState<number | null>(null);
  const [editarLote, setEditarLote] = useState<Lote | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const { mostrar, nodo } = useAvisos();

  if (error) return <ErrorCarga mensaje={error} onReintentar={recargar} />;
  if (!datos) return <Cargando />;
  const { terreno: t, lotes, plantas } = datos;
  const activo = t.estado === "ACTIVO";
  const enMapa = lotes.map((l, i) => ({
    id: l.id,
    nombre: l.nombre_lote,
    color: colorLote(i),
    sinPlantas: l.plantas_registradas === 0,
    fila_inicio: l.fila_inicio!,
    fila_fin: l.fila_fin!,
    col_inicio: l.col_inicio!,
    col_fin: l.col_fin!,
  }));
  const cambio = (mensaje: string) => {
    mostrar(mensaje);
    recargar();
    onCambio();
  };

  const alSeleccionar = (r: Rectangulo) => {
    const ocupada = enMapa.some(
      (l) => l.fila_inicio <= r.fila_fin && r.fila_inicio <= l.fila_fin && l.col_inicio <= r.col_fin && r.col_inicio <= l.col_fin,
    );
    if (ocupada) return setAviso("La selección se monta sobre un lote: marca solo celdas libres.");
    setAviso(null);
    setNuevo(r);
  };

  const eliminar = async () => {
    if (!window.confirm(`¿Eliminar ${t.nombre}? Solo se puede si nunca tuvo actividad.`)) return;
    try {
      await agro.eliminarTerreno(t.id);
      onCambio();
      onVolver();
    } catch (e) {
      mostrar(mensajeError(e), "error");
    }
  };

  return (
    <div className="space-y-4">
      {nodo}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <button type="button" onClick={onVolver} aria-label="Volver a los terrenos" className="mt-1 flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-muted">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h2 className="text-xl font-black tracking-tight text-foreground">
              {t.nombre}
              {!activo && <span className="ml-2 rounded-md bg-muted px-2 py-0.5 align-middle text-[11px] font-bold text-muted-foreground">Retirado</span>}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t.codigo}
              {t.ubicacion ? ` · ${t.ubicacion}` : ""} · {medidaTexto(t)}
            </p>
            {!activo && (
              <p className="text-xs text-muted-foreground">
                Retirado el {t.fecha_retiro ? fechaCorta(t.fecha_retiro, true) : "—"}: {t.motivo_retiro}
              </p>
            )}
          </div>
        </div>
        {activo && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setModal("editar")} className={claseBotonSecundario}>
              <Pencil size={16} /> Editar
            </button>
            {lotes.length === 0 && (
              <button type="button" onClick={() => setModal("repartir")} className={claseBoton}>
                <LandPlot size={16} /> Repartir en lotes
              </button>
            )}
            <button type="button" onClick={() => setModal("retirar")} className={`${claseBotonSecundario} text-destructive`}>
              <Archive size={16} /> Retirar
            </button>
          </div>
        )}
        {!activo && (
          <button type="button" onClick={eliminar} className={`${claseBotonSecundario} text-destructive`}>
            <Trash2 size={16} /> Eliminar
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Lotes", t.lotes_activos, `${t.celdas_ocupadas} de ${t.columnas * t.filas} celdas usadas`],
          ["Plantas vivas", t.plantas_activas, `${t.plantas_enfermas} enfermas`],
          ["Área", `${t.area_ha} ha`, `${t.largo_m} × ${t.ancho_m} m`],
          ["Tareas vencidas", t.tareas_vencidas, t.tareas_vencidas ? "revisar en el calendario" : "nada atrasado"],
        ].map(([titulo, valor, sub]) => (
          <div key={String(titulo)} className="rounded-xl border border-border bg-card p-3">
            <p className="text-[11px] font-bold text-muted-foreground">{titulo}</p>
            <p className="mt-1 text-lg font-black text-foreground tabular-nums">{valor}</p>
            <p className="truncate text-[11px] text-muted-foreground">{sub}</p>
          </div>
        ))}
      </div>

      <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <h3 className="flex items-center gap-2 text-sm font-black text-foreground">
          <Ruler size={16} /> Mapa del terreno
        </h3>
        {activo && lotes.length === 0 && (
          <p className="text-xs text-muted-foreground">
            Usa «Repartir en lotes» para dividirlo de una vez, o arrastra sobre el mapa para marcar cada lote.
          </p>
        )}
        <MapaTerreno
          columnas={t.columnas}
          filas={t.filas}
          lotes={enMapa}
          plantas={plantas}
          onSeleccion={activo ? alSeleccionar : undefined}
          onLote={setLote}
        />
        <LeyendaMapa conLibres={activo} />
        {aviso && <p className="text-xs font-semibold text-destructive">{aviso}</p>}
      </section>

      {lotes.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {lotes.map((l, i) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLote(l.id)}
              className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-md"
            >
              <span className="mt-1 h-3 w-3 shrink-0 rounded-[3px]" style={{ backgroundColor: colorLote(i) }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold text-foreground">{l.nombre_lote}</span>
                <span className="block text-xs text-muted-foreground">
                  {l.codigo_lote} · {textoRectangulo({ fila_inicio: l.fila_inicio!, fila_fin: l.fila_fin!, col_inicio: l.col_inicio!, col_fin: l.col_fin! })}
                </span>
                <span className="mt-1 block text-xs text-foreground">
                  {etapaCultivo(l.etapa, l.edad_meses)}
                  {l.etapa === "PLANTADO" ? ` · ${edadTexto(l.edad_meses)}` : ""} · {l.plantas_activas || l.cantidad_arboles}{" "}
                  árboles
                  {l.tareas_vencidas > 0 && <b className="text-destructive"> · {l.tareas_vencidas} vencidas</b>}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}

      {modal === "editar" && (
        <FormularioTerreno
          terreno={t}
          onCerrar={() => setModal(null)}
          onGuardado={() => {
            setModal(null);
            cambio("Terreno actualizado");
          }}
        />
      )}
      {modal === "repartir" && (
        <RepartirTerreno
          terreno={t}
          onCerrar={() => setModal(null)}
          onHecho={(d) => {
            setModal(null);
            cambio(`Terreno repartido en ${d.lotes.length} lotes`);
          }}
        />
      )}
      {modal === "retirar" && (
        <RetirarTerreno
          terreno={t}
          onCerrar={() => setModal(null)}
          onHecho={() => {
            setModal(null);
            cambio("Terreno retirado");
          }}
        />
      )}
      {(nuevo || editarLote) && (
        <FormularioLote
          key={editarLote?.id ?? "nuevo"}
          lote={editarLote}
          terreno={t}
          rect={nuevo ?? undefined}
          codigoSugerido={`${t.codigo}-L${lotes.length + 1}`}
          onCerrar={() => {
            setNuevo(null);
            setEditarLote(null);
          }}
          onGuardado={(l) => {
            setNuevo(null);
            setEditarLote(null);
            cambio(editarLote ? "Lote actualizado" : `«${l.nombre_lote}» registrado`);
          }}
        />
      )}
      {lote && (
        <DetalleDeLote
          id={lote}
          onCerrar={() => {
            setLote(null);
            recargar();
          }}
          onEditar={(l) => {
            setLote(null);
            setEditarLote(l);
          }}
        />
      )}
    </div>
  );
}

// ------------------------------------------------------------------ lista de terrenos

export function Terrenos() {
  const [retirados, setRetirados] = useState(false);
  const { datos, error, cargando, recargar } = useCarga(() => agro.terrenos(retirados), [retirados]);
  const [abierto, setAbierto] = useState<number | null>(null);
  // ?lote=<id> (p. ej. desde una alerta de sensores del panel) abre ese lote directamente.
  const params = useSearchParams();
  const [loteUrl, setLoteUrl] = useState<number | null>(() => Number(params.get("lote")) || null);
  const [nuevo, setNuevo] = useState(false);
  const [verViejos, setVerViejos] = useState(false);
  const { mostrar, nodo } = useAvisos();

  if (loteUrl) {
    return (
      <DetalleDeLote
        id={loteUrl}
        onCerrar={() => setLoteUrl(null)}
        onEditar={(l) => {
          // Editar se hace en el mapa de su terreno.
          setLoteUrl(null);
          if (l.terreno_id) setAbierto(l.terreno_id);
        }}
      />
    );
  }
  if (abierto) return <VistaTerreno id={abierto} onVolver={() => setAbierto(null)} onCambio={recargar} />;
  if (error) return <ErrorCarga mensaje={error} onReintentar={recargar} />;
  if (cargando && !datos) return <Cargando />;
  const terrenos = datos ?? [];

  return (
    <div className="space-y-4">
      {nodo}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
          <input type="checkbox" className="accent-primary" checked={retirados} onChange={(e) => setRetirados(e.target.checked)} />
          Ver terrenos retirados
        </label>
        <button type="button" onClick={() => setNuevo(true)} className={claseBoton}>
          <Plus size={16} /> Nuevo terreno
        </button>
      </div>

      {terrenos.length === 0 ? (
        <Vacio
          icono={<LandPlot size={22} />}
          titulo="Sin terrenos"
          texto="Registra un terreno con su número de filas y columnas de árboles; después repártelo en lotes."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {terrenos.map((t) => {
            const libre = t.columnas * t.filas - t.celdas_ocupadas;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setAbierto(t.id)}
                className={cn(
                  "flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 text-left shadow-sm transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-md",
                  t.estado === "RETIRADO" && "opacity-60",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <LandPlot size={20} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-bold text-foreground">{t.nombre}</p>
                      <p className="text-xs text-muted-foreground">
                        {t.codigo}
                        {t.ubicacion ? ` · ${t.ubicacion}` : ""}
                      </p>
                    </div>
                  </div>
                  {t.estado === "RETIRADO" && (
                    <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">Retirado</span>
                  )}
                </div>
                <p className="text-xs text-foreground">{medidaTexto(t)}</p>
                <div className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs">
                  <div>
                    <p className="text-muted-foreground">Lotes</p>
                    <p className="font-bold text-foreground">{t.lotes_activos}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Plantas vivas</p>
                    <p className="font-bold text-foreground">{t.plantas_activas}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Sin lote</p>
                    <p className="font-bold text-foreground">{libre} celdas</p>
                  </div>
                </div>
                {(t.tareas_vencidas > 0 || t.plantas_enfermas > 0) && (
                  <p className="text-xs font-bold text-destructive">
                    {[t.tareas_vencidas ? plural(t.tareas_vencidas, "tarea vencida", "tareas vencidas") : "", t.plantas_enfermas ? plural(t.plantas_enfermas, "planta enferma", "plantas enfermas") : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="border-t border-border pt-4">
        <button type="button" onClick={() => setVerViejos(!verViejos)} className="text-xs font-bold text-muted-foreground hover:text-foreground">
          {verViejos ? "Ocultar" : "Ver"} los lotes anteriores a los terrenos
        </button>
        {verViejos && (
          <div className="mt-3">
            <Lotes soloSinTerreno />
          </div>
        )}
      </div>

      {nuevo && (
        <FormularioTerreno
          terreno={null}
          onCerrar={() => setNuevo(false)}
          onGuardado={(d) => {
            setNuevo(false);
            mostrar(`«${d.terreno.nombre}» registrado`);
            recargar();
            setAbierto(d.terreno.id);
          }}
        />
      )}
    </div>
  );
}
