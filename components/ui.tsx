"use client";

import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowDown, CheckCircle2, Loader2, Lock, RefreshCw, X } from "lucide-react";
import { useSesion } from "./sesion";

/** Clases comunes de los controles de formulario del módulo. */
export const claseControl =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50";

export const claseBoton =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground transition-[opacity,transform] hover:opacity-90 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

export const claseBotonSecundario =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-bold text-foreground transition-[background-color,transform] hover:bg-muted active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

export function SinAcceso({ titulo }: { titulo: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-24 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <Lock size={26} />
      </div>
      <h1 className="text-lg font-black text-foreground">Sin acceso a {titulo}</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        No tienes el permiso para este apartado. Pídele a tu docente o al administrador que te lo asigne.
      </p>
    </div>
  );
}

/** Muestra el contenido solo si el usuario tiene alguno de los permisos. */
export function RequierePermiso({
  permisos,
  titulo,
  children,
}: {
  permisos: string[];
  titulo: string;
  children: ReactNode;
}) {
  const { permisos: codigos } = useSesion();
  if (!permisos.some((p) => codigos.has(p))) return <SinAcceso titulo={titulo} />;
  return <>{children}</>;
}

export function Encabezado({
  icono,
  titulo,
  descripcion,
  acciones,
}: {
  icono: ReactNode;
  titulo: string;
  descripcion: string;
  acciones?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          {icono}
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-black tracking-tight text-foreground">{titulo}</h1>
          <p className="text-sm text-muted-foreground">{descripcion}</p>
        </div>
      </div>
      {acciones && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
    </div>
  );
}

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const esControl = (e: EventTarget | null): e is Control =>
  e instanceof HTMLInputElement || e instanceof HTMLSelectElement || e instanceof HTMLTextAreaElement;

/** Mensaje en español de una regla del navegador (required, min, max…) que no se cumple. */
export function mensajeValidez(c: Control): string {
  const v = c.validity;
  if (v.valueMissing) {
    if (c instanceof HTMLSelectElement) return "Elija una opción";
    if (c.type === "date") return "Elija la fecha";
    if (c.type === "time") return "Indique la hora";
    return "Complete este campo";
  }
  if (v.badInput) return "Escriba un número válido";
  if (v.rangeUnderflow) return `Debe ser ${(c as HTMLInputElement).min} o más`;
  if (v.rangeOverflow) return `Debe ser ${(c as HTMLInputElement).max} o menos`;
  if (v.stepMismatch) return `Use múltiplos de ${(c as HTMLInputElement).step}`;
  if (v.tooShort) return `Escriba al menos ${(c as HTMLInputElement).minLength} caracteres`;
  if (v.typeMismatch) return c.type === "email" ? "Correo inválido" : "Formato inválido";
  if (v.patternMismatch) return c.title || "Formato inválido";
  return c.validationMessage;
}

/**
 * Etiqueta + control + ayuda. Si el control no cumple sus reglas (required,
 * min, max…) al enviar el formulario, el mensaje sale debajo del campo, el
 * borde se pone rojo y se lleva la vista al primer campo con error (en vez de
 * la burbuja del navegador). `error` sirve para reglas propias del formulario.
 */
export function Campo({
  etiqueta,
  ayuda,
  error,
  children,
  className = "",
}: {
  etiqueta: string;
  ayuda?: string;
  error?: string | null | false;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLLabelElement>(null);
  const [nativo, setNativo] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // «invalid» no burbujea: se escucha en la fase de captura.
    const alFallar = (e: Event) => {
      if (!esControl(e.target)) return;
      e.preventDefault(); // sin la burbuja del navegador
      setNativo(mensajeValidez(e.target));
      const primero = e.target.form?.querySelector("input:invalid, select:invalid, textarea:invalid");
      if (primero === e.target) {
        e.target.focus({ preventScroll: true });
        e.target.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    };
    const alCambiar = (e: Event) => {
      if (!esControl(e.target)) return;
      const c = e.target;
      // Una vez mostrado, el mensaje sigue lo que se escribe hasta que el campo queda bien.
      setNativo((antes) => (antes === null ? null : c.validity.valid ? null : mensajeValidez(c)));
    };
    el.addEventListener("invalid", alFallar, true);
    el.addEventListener("input", alCambiar, true);
    el.addEventListener("change", alCambiar, true);
    return () => {
      el.removeEventListener("invalid", alFallar, true);
      el.removeEventListener("input", alCambiar, true);
      el.removeEventListener("change", alCambiar, true);
    };
  }, []);

  // Si el valor cambia desde el código (p. ej. el título que se llena solo al elegir tipo y lote),
  // no hay evento «input»: tras cada render se revisa si el campo ya quedó bien. Sin dependencias a
  // propósito (el valor vive en el padre); no entra en bucle porque solo pasa de mensaje a null.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (nativo === null) return;
    const c = ref.current?.querySelector("input, select, textarea");
    if (c && esControl(c) && c.validity.valid) setNativo(null);
  });

  // Un error propio nuevo lleva la vista a este campo.
  useEffect(() => {
    if (error) ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [error]);

  const mensaje = error || nativo;
  return (
    <label
      ref={ref}
      data-error={mensaje ? "true" : undefined}
      className={`flex flex-col gap-1.5 ${className} ${mensaje ? "[&_:is(input,select,textarea)]:border-destructive [&_:is(input,select,textarea):focus-visible]:border-destructive [&_:is(input,select,textarea):focus-visible]:ring-destructive/25" : ""}`}
    >
      <span className="text-xs font-bold text-foreground">{etiqueta}</span>
      {children}
      {mensaje && (
        <span role="alert" className="flex items-center gap-1 text-[11px] font-semibold text-destructive">
          <AlertCircle size={12} className="shrink-0" /> {mensaje}
        </span>
      )}
      {ayuda && <span className="text-[11px] text-muted-foreground">{ayuda}</span>}
    </label>
  );
}

/** Ventana modal. Se cierra con Escape o al hacer clic fuera. */
export function Modal({
  abierto,
  titulo,
  subtitulo,
  onCerrar,
  children,
  pie,
  ancho = "max-w-xl",
}: {
  abierto: boolean;
  titulo: string;
  subtitulo?: string;
  onCerrar: () => void;
  children: ReactNode;
  pie?: ReactNode;
  ancho?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    document.addEventListener("keydown", onKey);
    panel.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [abierto, onCerrar]);

  if (!abierto) return null;
  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="animate-in fade-in absolute inset-0 bg-background/70 backdrop-blur-sm duration-150"
        onClick={onCerrar}
      />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={`animate-in fade-in zoom-in-[0.97] relative flex max-h-[92dvh] w-full ${ancho} flex-col rounded-t-2xl border border-border bg-card shadow-2xl outline-none duration-200 sm:rounded-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-black tracking-tight text-foreground">{titulo}</h2>
            {subtitulo && <p className="text-xs text-muted-foreground">{subtitulo}</p>}
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="-mr-2 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>
        <div className="custom-scrollbar flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {pie && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-6 py-4">
            {pie}
          </div>
        )}
      </div>
    </div>
  );
}

export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm font-semibold text-muted-foreground">
      <Loader2 size={18} className="animate-spin text-primary" /> {texto}
    </div>
  );
}

export function ErrorCarga({ mensaje, onReintentar }: { mensaje: string; onReintentar: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 px-6 py-10 text-center">
      <AlertCircle className="text-destructive" size={24} />
      <p className="text-sm font-semibold text-foreground">{mensaje}</p>
      <button type="button" onClick={onReintentar} className={claseBotonSecundario}>
        <RefreshCw size={14} /> Reintentar
      </button>
    </div>
  );
}

export function Vacio({
  icono,
  titulo,
  texto,
  accion,
}: {
  icono: ReactNode;
  titulo: string;
  texto: string;
  accion?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
      <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        {icono}
      </div>
      <p className="text-sm font-bold text-foreground">{titulo}</p>
      <p className="max-w-sm text-xs text-muted-foreground">{texto}</p>
      {accion && <div className="mt-3">{accion}</div>}
    </div>
  );
}

/** Punto de color del tipo de actividad. */
/** «1 tarea» / «3 tareas» (en vez de «tarea(s)»). */
export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export const colorTipo = (color: string | null | undefined) => color ?? "#64748b";

export function PuntoColor({
  color,
  className = "",
}: {
  color: string | null | undefined;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${className}`}
      style={{ backgroundColor: colorTipo(color) }}
    />
  );
}

const ESTILO_ESTADO: Record<string, string> = {
  PENDIENTE: "bg-muted text-muted-foreground",
  EN_PROCESO: "bg-info/15 text-info",
  FINALIZADA: "bg-success/20 text-primary",
  CANCELADA: "bg-destructive/10 text-destructive",
};
const TEXTO_ESTADO: Record<string, string> = {
  PENDIENTE: "Pendiente",
  EN_PROCESO: "En proceso",
  FINALIZADA: "Finalizada",
  CANCELADA: "Cancelada",
};

export function EstadoBadge({ estado }: { estado: string }) {
  return (
    <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${ESTILO_ESTADO[estado] ?? ""}`}>
      {TEXTO_ESTADO[estado] ?? estado}
    </span>
  );
}

// ------------------------------------------------------------------ prioridad

/**
 * Prioridad que elige el docente (ALTA, MEDIA, BAJA). No es lo mismo que una
 * actividad vencida o urgente, que la calcula el sistema con las fechas.
 */
export const ESTILO_PRIORIDAD: Record<string, string> = {
  ALTA: "bg-destructive/10 text-destructive",
  MEDIA: "bg-warning/15 text-warning-foreground dark:text-warning",
  BAJA: "bg-muted text-muted-foreground",
};

/** Para ordenar: las de prioridad alta primero. */
export const ordenPrioridad = (prioridad: string) => ({ ALTA: 0, MEDIA: 1, BAJA: 2 })[prioridad] ?? 1;

export function PrioridadBadge({ prioridad }: { prioridad: string }) {
  return (
    <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${ESTILO_PRIORIDAD[prioridad] ?? ""}`}>
      Prioridad {prioridad.toLowerCase()}
    </span>
  );
}

/**
 * Marca compacta para el calendario. Es una marca y no un color, porque el
 * color ya indica el tipo de actividad: «!» en las altas, flecha en las bajas;
 * las de prioridad media (la habitual) no llevan marca.
 */
export function MarcaPrioridad({ prioridad }: { prioridad: string }) {
  if (prioridad === "ALTA")
    return (
      <span
        title="Prioridad alta"
        aria-label="Prioridad alta"
        className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-destructive text-[9px] leading-none font-black text-destructive-foreground"
      >
        !
      </span>
    );
  if (prioridad === "BAJA")
    return (
      <ArrowDown size={11} className="shrink-0 text-muted-foreground" aria-label="Prioridad baja">
        <title>Prioridad baja</title>
      </ArrowDown>
    );
  return null;
}

// ------------------------------------------------------------------ avisos

interface Aviso {
  id: number;
  tipo: "ok" | "error";
  texto: string;
}

/** Avisos breves arriba a la derecha (éxito o error). */
export function useAvisos() {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const mostrar = useCallback((texto: string, tipo: Aviso["tipo"] = "ok") => {
    const id = Date.now() + Math.random();
    setAvisos((a) => [...a, { id, tipo, texto }]);
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), tipo === "error" ? 6000 : 3500);
  }, []);

  const nodo = (
    <div className="pointer-events-none fixed top-4 right-4 left-4 z-[130] flex flex-col items-end gap-2 sm:left-auto">
      {avisos.map((a) => (
        <div
          key={a.id}
          role="status"
          className={`animate-toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-card p-4 text-sm font-semibold shadow-xl ${
            a.tipo === "error" ? "border-destructive/30" : "border-primary/30"
          }`}
        >
          {a.tipo === "error" ? (
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-destructive" />
          ) : (
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-primary" />
          )}
          <span className="text-foreground">{a.texto}</span>
        </div>
      ))}
    </div>
  );
  return { mostrar, nodo };
}

/** Mensaje de un error de la API (o uno genérico). */
export const mensajeError = (e: unknown) =>
  e instanceof Error && e.message ? e.message : "Ocurrió un error inesperado";

/**
 * Carga datos con estado de carga, error y recarga. Mientras se recarga se
 * conservan los datos anteriores (la pantalla no parpadea).
 */
export function useCarga<T>(cargar: () => Promise<T>, deps: unknown[] = []) {
  const [version, setVersion] = useState(0);
  const clave = JSON.stringify([...deps, version]);
  const [resultado, setResultado] = useState<{ clave: string | null; datos: T | null; error: string | null }>(
    {
      clave: null,
      datos: null,
      error: null,
    },
  );

  useEffect(() => {
    let vigente = true;
    cargar()
      .then((datos) => vigente && setResultado({ clave, datos, error: null }))
      .catch((e) => vigente && setResultado((r) => ({ clave, datos: r.datos, error: mensajeError(e) })));
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);
  return { datos: resultado.datos, error: resultado.error, cargando: resultado.clave !== clave, recargar };
}
