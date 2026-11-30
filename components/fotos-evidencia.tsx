"use client";

import { useEffect, useState } from "react";
import { Camera, EyeOff, Eye, ImageOff, Loader2, Sprout } from "lucide-react";
import { agro, EvidenciaTarea, Foto } from "@/services/agronomia";
import { cn } from "@/lib/utils";
import { Modal, claseBoton, claseBotonSecundario, claseControl, mensajeError } from "./ui";

const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString("es-EC", {
    timeZone: "America/Guayaquil",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/**
 * Pide la imagen con la sesión (no hay URL pública) y la muestra desde un blob.
 * El componente que la usa lleva `key` por foto, así que no hace falta reiniciar el estado.
 */
function useImagen(foto: Foto, miniatura: boolean) {
  const [url, setUrl] = useState<string | null>(null);
  const [fallo, setFallo] = useState(false);
  const ruta = miniatura ? foto.url_miniatura : foto.url;
  useEffect(() => {
    let vivo = true;
    let creada: string | null = null;
    agro
      .fotoArchivo(ruta)
      .then((blob) => {
        if (!vivo) return;
        creada = URL.createObjectURL(blob);
        setUrl(creada);
      })
      .catch(() => vivo && setFallo(true));
    return () => {
      vivo = false;
      if (creada) URL.revokeObjectURL(creada);
    };
  }, [ruta]);
  return { url, fallo };
}

function Miniatura({ foto, onAbrir }: { foto: Foto; onAbrir: () => void }) {
  const { url, fallo } = useImagen(foto, true);
  return (
    <button
      type="button"
      onClick={onAbrir}
      title={foto.oculta ? `Oculta: ${foto.motivo_ocultar}` : "Ver la foto"}
      className={cn(
        "relative size-20 shrink-0 overflow-hidden rounded-lg border border-border bg-muted",
        !foto.cuenta && "opacity-50",
      )}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- blob de una foto protegida, no se optimiza
        <img src={url} alt={`Foto de evidencia ${foto.id}`} className="size-full object-cover" />
      ) : (
        <span className="flex size-full items-center justify-center text-muted-foreground">
          {fallo ? <ImageOff size={18} /> : <Loader2 size={16} className="animate-spin" />}
        </span>
      )}
      {foto.oculta && (
        <span className="absolute inset-x-0 bottom-0 bg-black/70 py-0.5 text-[10px] font-bold text-white">Oculta</span>
      )}
      {!foto.oculta && foto.codigo_planta && (
        <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-1 py-0.5 text-[10px] text-white">
          {foto.codigo_planta}
        </span>
      )}
    </button>
  );
}

/** La foto grande, con sus datos y el botón para ocultarla o volver a mostrarla. */
function VerFoto({
  foto,
  puedeOcultar,
  onCerrar,
  onCambio,
}: {
  foto: Foto;
  puedeOcultar: boolean;
  onCerrar: () => void;
  onCambio: (f: Foto) => void;
}) {
  const { url, fallo } = useImagen(foto, false);
  const [ocultando, setOcultando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cambiar = async (oculta: boolean) => {
    setOcupado(true);
    setError(null);
    try {
      onCambio(await agro.ocultarFoto(foto.id, oculta, oculta ? motivo.trim() : undefined));
      setOcultando(false);
      setMotivo("");
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Modal
      abierto
      titulo="Foto de evidencia"
      subtitulo={[
        foto.codigo_planta ? `Planta ${foto.codigo_planta}` : "Foto de la tarea",
        foto.tomada_en ? `tomada el ${fechaHora(foto.tomada_en)}` : null,
        `subida el ${fechaHora(foto.subida_en)}`,
      ]
        .filter(Boolean)
        .join(" · ")}
      onCerrar={onCerrar}
      ancho="max-w-3xl"
      pie={
        puedeOcultar && !ocultando ? (
          <div className="flex justify-end">
            {foto.oculta ? (
              <button type="button" className={claseBotonSecundario} disabled={ocupado} onClick={() => cambiar(false)}>
                {ocupado ? <Loader2 size={15} className="animate-spin" /> : <Eye size={15} />} Volver a mostrar
              </button>
            ) : (
              <button type="button" className={claseBotonSecundario} onClick={() => setOcultando(true)}>
                <EyeOff size={15} /> Ocultar
              </button>
            )}
          </div>
        ) : undefined
      }
    >
      <div className="space-y-3">
        <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-xl bg-muted">
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element -- blob de una foto protegida
            <img src={url} alt={`Foto de evidencia ${foto.id}`} className="max-h-[60vh] w-auto object-contain" />
          ) : fallo ? (
            <p className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
              <ImageOff size={18} /> No se pudo cargar la foto
            </p>
          ) : (
            <Loader2 size={20} className="animate-spin text-muted-foreground" />
          )}
        </div>
        {foto.oculta && (
          <p className="rounded-lg bg-muted px-3 py-2 text-xs text-foreground">
            <b>Oculta:</b> {foto.motivo_ocultar}. No cuenta para el mínimo de fotos.
          </p>
        )}
        {!foto.oculta && !foto.cuenta && (
          <p className="rounded-lg bg-muted px-3 py-2 text-xs text-foreground">
            Es de un registro anulado: queda como historial y no cuenta para el mínimo.
          </p>
        )}
        {ocultando && (
          <div className="space-y-2">
            <input
              className={claseControl}
              placeholder="Motivo (lo verá el estudiante): borrosa, de otra tarea…"
              value={motivo}
              maxLength={300}
              onChange={(e) => setMotivo(e.target.value)}
              autoFocus
            />
            <p className="text-[11px] text-muted-foreground">
              La foto no se borra. Si la tarea estaba finalizada y se queda sin el mínimo de fotos, vuelve a «En
              proceso» para que el estudiante suba otra.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className={claseBotonSecundario} onClick={() => setOcultando(false)}>
                Cancelar
              </button>
              <button
                type="button"
                className={claseBoton}
                disabled={ocupado || motivo.trim().length < 3}
                onClick={() => cambiar(true)}
              >
                {ocupado && <Loader2 size={14} className="animate-spin" />} Ocultar foto
              </button>
            </div>
          </div>
        )}
        {error && <p className="text-xs font-semibold text-destructive">{error}</p>}
      </div>
    </Modal>
  );
}

/**
 * Fotos de evidencia de una tarea (v13): miniaturas, aviso si faltan y, para el
 * docente, ver la foto grande y ocultarla con un motivo.
 */
export function FotosTarea({
  evidencia,
  puedeOcultar = true,
  onTareaReabierta,
}: {
  evidencia: EvidenciaTarea | undefined;
  puedeOcultar?: boolean;
  onTareaReabierta?: () => void;
}) {
  // Fotos que el docente ocultó o volvió a mostrar en esta pantalla (por id).
  const [cambios, setCambios] = useState<Record<number, Foto>>({});
  const [abierta, setAbierta] = useState<Foto | null>(null);
  const fotos = (evidencia?.fotos ?? []).map((f) => cambios[f.id] ?? f);
  if (!evidencia || (evidencia.fotos_minimas === 0 && fotos.length === 0)) return null;

  const minimo = evidencia.fotos_minimas;
  const visibles = fotos.filter((f) => f.cuenta).length;
  const faltan = Math.max(minimo - visibles, 0);

  return (
    <div className="space-y-2">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <Camera size={13} /> Fotos de evidencia: {visibles}
        {minimo > 0 && ` · mínimo ${minimo}`}
        {evidencia.fotos_por_planta && evidencia.fotos_maximas_planta
          ? ` · hasta ${evidencia.fotos_maximas_planta} por planta`
          : ""}
      </p>
      {fotos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {fotos.map((f) => (
            <Miniatura key={f.id} foto={f} onAbrir={() => setAbierta(f)} />
          ))}
        </div>
      )}
      {faltan > 0 && (
        <p className="flex items-center gap-2 rounded-lg bg-warning/10 px-3 py-2 text-xs font-semibold text-foreground">
          <Camera size={14} className="shrink-0 text-warning-foreground dark:text-warning" />
          Faltan fotos ({visibles} de {minimo})
        </p>
      )}
      {fotos.some((f) => f.codigo_planta) && (
        <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <Sprout size={11} /> Las que llevan código son de una planta concreta.
        </p>
      )}
      {abierta && (
        <VerFoto
          key={abierta.id}
          foto={abierta}
          puedeOcultar={puedeOcultar}
          onCerrar={() => setAbierta(null)}
          onCambio={(f) => {
            const nuevas = fotos.map((x) => (x.id === f.id ? f : x));
            setCambios((c) => ({ ...c, [f.id]: f }));
            setAbierta(f);
            if (f.oculta && nuevas.filter((x) => x.cuenta).length < minimo) onTareaReabierta?.();
          }}
        />
      )}
    </div>
  );
}
