/** Columna de un CSV: encabezado y cómo obtener el valor de cada fila. */
export interface ColumnaCsv<T> {
  titulo: string;
  valor: (fila: T) => string | number | boolean | null | undefined;
}

/**
 * Descarga un CSV que Excel en español abre bien: separador «;», coma
 * decimal y BOM para que respete las tildes.
 */
export function descargarCsv<T>(nombre: string, columnas: ColumnaCsv<T>[], filas: T[]) {
  const celda = (v: string | number | boolean | null | undefined) => {
    if (v === null || v === undefined) return "";
    const texto = typeof v === "number" ? String(v).replace(".", ",") : typeof v === "boolean" ? (v ? "Sí" : "No") : v;
    return /[";\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
  };
  const lineas = [
    columnas.map((c) => celda(c.titulo)).join(";"),
    ...filas.map((f) => columnas.map((c) => celda(c.valor(f))).join(";")),
  ];
  const blob = new Blob([`﻿${lineas.join("\r\n")}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nombre}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
