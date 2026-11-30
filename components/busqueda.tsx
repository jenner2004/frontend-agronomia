"use client";

import { useEffect, useRef, useState } from "react";
import { GraduationCap, Loader2, Map as MapIcon, Package, Search, Sprout, Trees, Users, CalendarDays, X } from "lucide-react";
import { agro, ResultadoBusqueda } from "@/services/agronomia";
import { EnlaceShell } from "./sesion";
import { fechaCorta } from "@/lib/fechas";
import { PuntoColor, claseControl, mensajeError } from "./ui";
import { cn } from "@/lib/utils";

const RUTA = "/dashboard/agronomia";

interface Item {
  clave: string;
  titulo: string;
  detalle: string;
  href: string | null;
  icono: React.ReactNode;
}

/** Convierte la respuesta en grupos con enlaces (sin enlace si no tiene permiso para el apartado). */
function grupos(r: ResultadoBusqueda, permisos: Set<string>): { titulo: string; items: Item[] }[] {
  const si = (p: string, href: string) => (permisos.has(p) ? href : null);
  return [
    {
      titulo: "Terrenos",
      items: r.terrenos.map((t) => ({
        clave: `t${t.id}`,
        titulo: `${t.codigo} · ${t.nombre}`,
        detalle: t.estado === "ACTIVO" ? "Terreno" : "Terreno retirado",
        href: si("AGRO_LOTES", `${RUTA}/lotes`),
        icono: <MapIcon size={15} />,
      })),
    },
    {
      titulo: "Lotes",
      items: r.lotes.map((l) => ({
        clave: `l${l.id}`,
        titulo: l.nombre_lote,
        detalle: `${l.codigo_lote} · ${l.etapa === "PLANTADO" ? "Plantado" : "En preparación"}${l.estado !== "ACTIVO" ? " · retirado" : ""}`,
        href: si("AGRO_LOTES", `${RUTA}/lotes?lote=${l.id}`),
        icono: <Trees size={15} />,
      })),
    },
    {
      titulo: "Plantas",
      items: r.plantas.map((p) => ({
        clave: `p${p.id}`,
        titulo: p.codigo_planta,
        detalle: `${p.lote} · ${p.estado_planta}`,
        href: si("AGRO_LOTES", `${RUTA}/lotes?lote=${p.lote_id}`),
        icono: <Sprout size={15} />,
      })),
    },
    {
      titulo: "Actividades",
      items: r.actividades.map((a) => ({
        clave: `a${a.id}`,
        titulo: a.titulo,
        detalle: `${fechaCorta(a.fecha, true)} · ${a.tipo} · ${a.lote}${a.estado !== "ACTIVA" ? " · cancelada" : ""}`,
        href: si("AGRO_ACTIVIDADES", `${RUTA}/calendario?fecha=${a.fecha}&actividad=${a.id}`),
        icono: <PuntoColor color={a.color} />,
      })),
    },
    {
      titulo: "Insumos",
      items: r.insumos.map((i) => ({
        clave: `i${i.id}`,
        titulo: i.nombre,
        detalle: `Stock ${i.stock_actual} ${i.unidad}${i.estado !== "ACTIVO" ? " · inactivo" : ""}`,
        href: si("AGRO_INSUMOS", `${RUTA}/insumos`),
        icono: <Package size={15} />,
      })),
    },
    {
      titulo: "Cursos",
      items: r.cursos.map((c) => ({
        clave: `c${c.id}`,
        titulo: c.nombre,
        detalle: [c.periodo, c.paralelo].filter(Boolean).join(" · "),
        href: si("AGRO_CURSOS", `${RUTA}/cursos`),
        icono: <GraduationCap size={15} />,
      })),
    },
    {
      titulo: "Estudiantes",
      items: r.estudiantes.map((e) => ({
        clave: `e${e.id}`,
        titulo: e.nombre,
        detalle: "Ver su historial de actividades",
        href: si("AGRO_REPORTES", `${RUTA}/reportes?reporte=historial&q=${encodeURIComponent(e.nombre)}`),
        icono: <Users size={15} />,
      })),
    },
  ].filter((g) => g.items.length);
}

/** Búsqueda general de información agronómica (HU02), en el inicio. */
export function BusquedaAgronomica({ permisos }: { permisos: Set<string> }) {
  const [texto, setTexto] = useState("");
  const [abierta, setAbierta] = useState(false);
  const [estado, setEstado] = useState<{ q: string; datos: ResultadoBusqueda | null; error: string | null }>({
    q: "",
    datos: null,
    error: null,
  });
  const caja = useRef<HTMLDivElement>(null);
  const q = texto.trim();

  useEffect(() => {
    if (q.length < 2) return;
    let vigente = true;
    const t = setTimeout(() => {
      agro
        .buscar(q)
        .then((datos) => vigente && setEstado({ q, datos, error: null }))
        .catch((e) => vigente && setEstado({ q, datos: null, error: mensajeError(e) }));
    }, 300);
    return () => {
      vigente = false;
      clearTimeout(t);
    };
  }, [q]);

  // Cerrar al hacer clic fuera.
  useEffect(() => {
    const cerrar = (e: MouseEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierta(false);
    };
    document.addEventListener("mousedown", cerrar);
    return () => document.removeEventListener("mousedown", cerrar);
  }, []);

  const buscando = q.length >= 2 && estado.q !== q;
  const lista = estado.datos && estado.q === q ? grupos(estado.datos, permisos) : [];

  return (
    <div ref={caja} className="relative w-full sm:w-96">
      <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
      <input
        type="text"
        role="searchbox"
        className={cn(claseControl, "pr-9 pl-9")}
        placeholder="Buscar en el cultivo…"
        title="Lotes, plantas, actividades, insumos, cursos y estudiantes"
        value={texto}
        maxLength={100}
        onChange={(e) => {
          setTexto(e.target.value);
          setAbierta(true);
        }}
        onFocus={() => setAbierta(true)}
        onKeyDown={(e) => e.key === "Escape" && setAbierta(false)}
        aria-label="Buscar información agronómica"
      />
      {buscando ? (
        <Loader2 size={16} className="absolute top-1/2 right-3 -translate-y-1/2 animate-spin text-muted-foreground" />
      ) : (
        texto && (
          <button
            type="button"
            onClick={() => setTexto("")}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
            aria-label="Borrar búsqueda"
          >
            <X size={14} />
          </button>
        )
      )}
      {abierta && q.length >= 2 && !buscando && (
        <div className="custom-scrollbar absolute right-0 z-40 mt-2 max-h-[70vh] w-full overflow-y-auto rounded-xl border border-border bg-card shadow-xl sm:w-[26rem]">
          {estado.error ? (
            <p className="px-4 py-6 text-center text-xs text-destructive">{estado.error}</p>
          ) : !lista.length ? (
            <p className="px-4 py-6 text-center text-xs text-muted-foreground">
              <CalendarDays size={18} className="mx-auto mb-1" />
              Nada coincide con «{q}».
            </p>
          ) : (
            lista.map((g) => (
              <div key={g.titulo} className="border-b border-border py-1 last:border-0">
                <p className="px-4 pt-2 pb-1 text-[11px] font-bold text-muted-foreground uppercase">{g.titulo}</p>
                {g.items.map((it) => {
                  const contenido = (
                    <>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        {it.icono}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-foreground">{it.titulo}</span>
                        <span className="block truncate text-xs text-muted-foreground">{it.detalle}</span>
                      </span>
                    </>
                  );
                  return it.href ? (
                    <EnlaceShell key={it.clave} href={it.href} className="flex items-center gap-3 px-4 py-2 hover:bg-muted/60">
                      {contenido}
                    </EnlaceShell>
                  ) : (
                    <div key={it.clave} className="flex items-center gap-3 px-4 py-2">
                      {contenido}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
