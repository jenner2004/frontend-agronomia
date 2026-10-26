import type { Rectangulo } from "@/services/agronomia";

/** Colores de los lotes en el mapa (se repiten si hay más de 8). */
export const COLORES_LOTE = ["#16a34a", "#2563eb", "#d97706", "#9333ea", "#0891b2", "#db2777", "#65a30d", "#dc2626"];
export const colorLote = (i: number) => COLORES_LOTE[i % COLORES_LOTE.length];

/** Árboles de un rectángulo de la cuadrícula. */
export const arbolesDe = (r: Rectangulo) => (r.fila_fin - r.fila_inicio + 1) * (r.col_fin - r.col_inicio + 1);

/** Hectáreas de N árboles con el marco de plantación (m × m). */
export const hectareas = (arboles: number, dPlantas: number, dFilas: number) =>
  Math.round(((arboles * dPlantas * dFilas) / 10_000) * 100) / 100;

const cortes = (total: number, partes: number) =>
  Array.from({ length: partes }, (_, i) => [
    Math.floor((i * total) / partes) + 1,
    Math.floor(((i + 1) * total) / partes),
  ]);

/**
 * Misma regla que el backend (terrenos.service.ts): reparte la cuadrícula en
 * `n` bloques rectangulares lo más cuadrados posible en metros. Sirve para la
 * vista previa; quien decide es el backend.
 */
export function repartirCuadricula(columnas: number, filas: number, n: number, dPlantas: number, dFilas: number) {
  let mejor: { a: number; b: number; d: number } | null = null;
  for (let a = 1; a <= n; a++) {
    if (n % a) continue;
    const b = n / a;
    if (a > columnas || b > filas) continue;
    const d = Math.abs(Math.log(((columnas / a) * dPlantas) / ((filas / b) * dFilas)));
    if (!mejor || d < mejor.d) mejor = { a, b, d };
  }
  if (!mejor) return null;
  const enColumnas = cortes(columnas, mejor.a),
    enFilas = cortes(filas, mejor.b);
  return enFilas.flatMap(([fi, ff]) =>
    enColumnas.map(([ci, cf]) => ({ fila_inicio: fi, fila_fin: ff, col_inicio: ci, col_fin: cf })),
  );
}

/** «filas 1–4, columnas 1–6» */
export const textoRectangulo = (r: Rectangulo) =>
  `filas ${r.fila_inicio}–${r.fila_fin}, columnas ${r.col_inicio}–${r.col_fin}`;
