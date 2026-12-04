import { apiBlob, apiFetch } from "./api";

/** API del módulo de gestión agronómica (backend-agronomia). */
/**
 * Nombres de tipos de actividad que se crearon sin tilde. En la base no se
 * cambian (el script SQL y las apps los ubican por ese nombre); solo se
 * muestran bien escritos.
 */
const TIPOS_CON_TILDE: Record<string, string> = {
  "Inspeccion Fitosanitaria": "Inspección Fitosanitaria",
  Fertilizacion: "Fertilización",
  Floracion: "Floración",
  Fructificacion: "Fructificación",
  Polinizacion: "Polinización",
  "Preparacion del Suelo": "Preparación del Suelo",
};
/** Nombre de un tipo como se muestra (con tilde si se creó sin ella). */
export const nombreVisible = (nombre: string) => TIPOS_CON_TILDE[nombre] ?? nombre;
const CLAVES_TIPO = new Set(["tipo", "nombre", "nombre_tarea", "tipo_tarea"]);

function conTildes(v: unknown, clave = ""): unknown {
  if (typeof v === "string") return CLAVES_TIPO.has(clave) ? (TIPOS_CON_TILDE[v] ?? v) : v;
  if (Array.isArray(v)) return v.map((x) => conTildes(x, clave));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conTildes(x, k)]));
  return v;
}

const api = async <T>(ruta: string, metodo = "GET", cuerpo?: unknown) => {
  const datos = await apiFetch<T>(`/agronomia${ruta}`, {
    method: metodo,
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  // La configuración de tipos recibe el nombre real: al guardar se envía tal cual.
  return ruta.startsWith("/configuracion/") ? datos : (conTildes(datos) as T);
};

// ------------------------------------------------------------------ tipos

/** Usuario de la sesión, con sus permisos (GET /auth/me de backend-agronomia). */
export interface PerfilSesion {
  sub: number;
  nombres: string;
  apellidos: string;
  rol: string;
  permisos: string[];
}

export type Etapa = "PREPARACION_TERRENO" | "PLANTADO";
export type Prioridad = "ALTA" | "MEDIA" | "BAJA";
export type EstadoTarea = "PENDIENTE" | "EN_PROCESO" | "FINALIZADA" | "CANCELADA";
export type CategoriaInsumo =
  | "FERTILIZANTE"
  | "ABONO"
  | "PLAGUICIDA"
  | "AGUA"
  | "SEMILLA"
  | "HERRAMIENTA"
  | "OTRO";

/** App que registra el resultado: Producción (Jordan) o Sanidad (Abad). */
export type AppRegistro = "PRODUCCION" | "SANIDAD";

/** Dato que devuelve el estudiante: una columna genérica de `registros` con su etiqueta. */
export interface CampoRegistro {
  campo: string;
  etiqueta: string;
  unidad: string | null;
  obligatorio: boolean;
  /** Campos de lista: la app guarda `valor` y se muestra `etiqueta`. */
  opciones: { valor: string; etiqueta: string }[] | null;
}

export interface TipoActividad {
  id: number;
  nombre: string;
  descripcion: string | null;
  color: string | null;
  consume_insumos: boolean;
  app_registro: AppRegistro;
  campos: CampoRegistro[];
}

export type PlantaDeActividad = Pick<Planta, "id" | "codigo_planta" | "estado_planta" | "fila" | "columna">;

export interface LoteResumen {
  id: number;
  codigo_lote: string;
  nombre_lote: string;
  etapa: Etapa;
  edad_meses: number | null;
  cantidad_arboles: number | null;
  /** Plantas registradas que no están inactivas (solo en el catálogo). */
  plantas_vivas?: number;
}

export interface Lote extends LoteResumen {
  ubicacion: string | null;
  area_hectareas: number | null;
  estado: "ACTIVO" | "INACTIVO";
  fecha_siembra: string | null;
  fecha_siembra_estimada: boolean;
  fecha_inicio_registro: string;
  variedad: string | null;
  /** Terreno y rectángulo de su cuadrícula (null en los lotes anteriores a los terrenos). */
  terreno_id: number | null;
  terreno: string | null;
  fila_inicio: number | null;
  fila_fin: number | null;
  col_inicio: number | null;
  col_fin: number | null;
  plantas_registradas: number;
  plantas_activas: number;
  ultima_actividad: string | null;
  tareas_pendientes: number;
  tareas_vencidas: number;
}

export type EstadoPlanta = "ACTIVA" | "EN_PRODUCCION" | "ENFERMA" | "INACTIVA";

export interface Planta {
  id: number;
  codigo_planta: string;
  estado_planta: EstadoPlanta;
  fecha_siembra: string | null;
  fila: number | null;
  columna: number | null;
}

export interface Rectangulo {
  fila_inicio: number;
  fila_fin: number;
  col_inicio: number;
  col_fin: number;
}

/** Terreno: cuadrícula de árboles (columnas × filas) con su marco de plantación. */
export interface Terreno {
  id: number;
  codigo: string;
  nombre: string;
  ubicacion: string | null;
  columnas: number;
  filas: number;
  distancia_plantas_m: number;
  distancia_filas_m: number;
  largo_m: number;
  ancho_m: number;
  area_ha: number;
  estado: "ACTIVO" | "RETIRADO";
  fecha_retiro: string | null;
  motivo_retiro: string | null;
  observacion: string | null;
  lotes_activos: number;
  celdas_ocupadas: number;
  plantas_activas: number;
  plantas_enfermas: number;
  tareas_vencidas: number;
}

export interface DetalleTerreno {
  terreno: Terreno;
  lotes: Lote[];
  plantas: (Pick<Planta, "id" | "codigo_planta" | "estado_planta" | "fila" | "columna"> & { lote_id: number })[];
}

export interface Insumo {
  id: number;
  nombre: string;
  categoria: CategoriaInsumo;
  unidad: string;
  stock_actual: number;
  stock_minimo: number;
  estado: "ACTIVO" | "INACTIVO";
  comprometido_7_dias: number;
  usado_mes: number;
}

export interface CursoResumen {
  id: number;
  nombre: string;
  periodo: string;
  paralelo: string | null;
  estudiantes: number;
}

export interface Curso extends CursoResumen {
  carrera_id: number;
  carrera: string;
  semestre: number | null;
  docente_id: number;
  docente: string;
  activo: boolean;
}

export interface Estudiante {
  id: number;
  cedula: string;
  nombres: string;
  apellidos: string;
  correo: string;
  carrera?: string | null;
}

export interface Catalogos {
  tipos: TipoActividad[];
  lotes: LoteResumen[];
  insumos: Pick<Insumo, "id" | "nombre" | "categoria" | "unidad" | "stock_actual">[];
  cursos: CursoResumen[];
}

export interface Asignado {
  tarea_id: number;
  usuario_id: number;
  nombre: string;
  estado: EstadoTarea;
}

export interface Planificacion {
  id: number;
  titulo: string;
  tipo_tarea_id: number;
  tipo: string;
  color: string | null;
  consume_insumos: boolean;
  lote_id: number;
  lote: string;
  planta_id: number | null;
  planta: string | null;
  /** Plantas concretas (vacío = todo el lote). */
  plantas: PlantaDeActividad[];
  app_registro: AppRegistro;
  campos: CampoRegistro[];
  curso_id: number | null;
  curso: string | null;
  fecha: string;
  fecha_fin: string | null;
  hora_inicio: string | null;
  hora_fin: string | null;
  serie_id: string | null;
  recomendacion_id: number | null;
  recomendacion: string | null;
  /** La elige el docente; «vencida» la calcula el sistema con las fechas. */
  prioridad: Prioridad;
  observacion: string | null;
  creado_por: string | null;
  insumos: { insumo_id: number; nombre: string; unidad: string; cantidad: number; stock: number }[];
  asignados: Asignado[];
}

/**
 * Sugerencia del calendario: sale de una recomendación (edad del cultivo y mes)
 * o es la reinspección de una afectación que Sanidad aún no resuelve.
 */
export interface Sugerencia {
  origen: "RECOMENDACION" | "REINSPECCION";
  lote_id: number;
  lote: string;
  /** null en las reinspecciones. */
  recomendacion_id: number | null;
  titulo: string;
  descripcion: string;
  tipo_tarea_id: number;
  tipo: string;
  color: string | null;
  prioridad: Prioridad;
  frecuencia_dias: number | null;
  edad_meses: number | null;
  fuente?: string | null;
  fecha: string;
  // Solo en las reinspecciones:
  afectacion_id?: number;
  planta_id?: number;
  codigo_planta?: string;
  severidad?: string;
  dias?: number;
  atrasada?: boolean;
}

/** Clave única de una sugerencia (para listas y para reabrir su detalle). */
export const claveSugerencia = (s: Sugerencia) =>
  s.origen === "REINSPECCION" ? `r-${s.afectacion_id}` : `${s.lote_id}-${s.recomendacion_id}-${s.fecha}`;

export interface Recomendacion {
  id: number;
  titulo: string;
  descripcion: string;
  tipo_tarea_id: number;
  tipo: string;
  color: string | null;
  etapa_lote: Etapa;
  edad_min_meses: number;
  edad_max_meses: number | null;
  mes_inicio: number;
  mes_fin: number;
  frecuencia_dias: number | null;
  prioridad: Prioridad;
  fuente: string | null;
  activo: boolean;
}

export interface Alerta {
  tipo:
    | "TAREA_VENCIDA"
    | "STOCK_BAJO"
    | "STOCK_INSUFICIENTE"
    | "SIN_ASIGNAR"
    | "LOTE_SIN_ACTIVIDAD"
    | "RECOMENDACION"
    | "SENSOR_FUERA_RANGO";
  nivel: "ALTA" | "MEDIA";
  titulo: string;
  detalle: string;
  referencia_id: number;
  lote_id: number | null;
  fecha: string | null;
  /** Solo SENSOR_FUERA_RANGO: variable medida y tipo de tarea sugerido (Riego si la humedad está baja). */
  variable?: VariableAmbiental;
  tipo_tarea_id?: number | null;
}

/** Variables de los sensores de Monitoreo ambiental (lote y alertas: solo temperatura y humedad). */
export type VariableAmbiental = "TEMPERATURA" | "HUMEDAD" | "PH" | "LUMINOSIDAD";
export type EstadoLectura = "NORMAL" | "BAJO" | "ALTO" | "SIN_RANGO" | "SIN_DATOS";

/** Sensor de un lote con su última lectura (tablas de Monitoreo ambiental; el ERP solo las lee). */
export interface SensorLote {
  id: number;
  tipo: VariableAmbiental;
  unidad: string | null;
  umbral_min: number | null;
  umbral_max: number | null;
  dispositivo_id: number;
  dispositivo: string;
  lote_id: number;
  lote: string;
  valor: number | null;
  /** ISO con hora de Ecuador (-05:00). */
  fecha: string | null;
  horas: number | null;
  reciente: boolean;
  estado: EstadoLectura;
  /** Resumen por día (hora de Ecuador) de los últimos `dias` días. */
  serie: { dia: string; promedio: number; minimo: number; maximo: number; lecturas: number }[];
}

export interface CondicionesLote {
  /** false = las tablas de Monitoreo ambiental no existen o no tienen la forma esperada. */
  disponible: boolean;
  dias: number;
  dias_reciente: number;
  sensores: SensorLote[];
}

/** Una lectura de un sensor (pantalla de sensores). */
export interface LecturaSensor {
  id: number;
  sensor_id: number;
  tipo: VariableAmbiental;
  unidad: string | null;
  valor: number;
  /** ISO con hora de Ecuador (-05:00). */
  fecha: string;
  umbral_min: number | null;
  umbral_max: number | null;
  dispositivo: string;
  lote: string;
  estado: EstadoLectura;
}

export interface DatosSensores extends CondicionesLote {
  /** Dispositivos apagados (no se muestran). */
  dispositivos_inactivos: number;
  /** Las 200 lecturas más recientes del periodo. */
  lecturas: LecturaSensor[];
}

export interface SemanaAmbiente {
  semana: string;
  tipo: VariableAmbiental;
  unidad: string | null;
  promedio: number;
  minimo: number;
  maximo: number;
  lecturas: number;
  fuera_rango: number;
}

export interface Panel {
  indicadores: {
    tareas_hoy: number;
    tareas_vencidas: number;
    finalizadas_mes: number;
    /** Terminadas a más tardar en su fecha límite (solo las que tienen fecha de finalización). */
    a_tiempo_mes: number;
    programadas_mes: number;
    insumos_bajo_minimo: number;
    sin_asignar: number;
    /** Resultados devueltos que esperan validación. */
    por_revisar: number;
  };
  alertas: Alerta[];
  agenda: {
    id: number;
    titulo: string;
    fecha: string;
    hora_inicio: string | null;
    hora_fin: string | null;
    tipo: string;
    color: string | null;
    lote: string;
    prioridad: Prioridad;
    asignados: number;
    finalizadas: number;
  }[];
  lotes: {
    id: number;
    nombre_lote: string;
    etapa: Etapa;
    edad_meses: number | null;
    cantidad_arboles: number | null;
    ultima_actividad: string | null;
    vencidas: number;
    proximas: number;
  }[];
  semana: { fecha: string; actividades: number }[];
  /** Filtros con que se calculó (el periodo por omisión es el mes en curso). */
  filtro: { desde: string; hasta: string; lote_id: number | null; tipo_tarea_id: number | null };
  /** Datos de los gráficos (las mismas cifras que el reporte de cumplimiento). */
  graficos: {
    resumen: Conteo & { actividades_sin_asignar: number | null };
    por_tipo: (Conteo & { tipo: string; color: string | null })[];
    por_lote: (Conteo & { lote_id: number; lote: string })[];
    /** Por semana: tareas que vencían esa semana, terminadas y a tiempo. */
    tendencia: { semana: string; programadas: number; terminadas: number; a_tiempo: number }[];
    registros: { por_revisar: number; validados: number; anulados: number };
  };
}

export interface FiltroPanel {
  desde?: string;
  hasta?: string;
  lote_id?: number;
  tipo_tarea_id?: number;
}

export interface MiTarea {
  id: number;
  estado: EstadoTarea;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  tipo: string;
  color: string | null;
  lote: string;
  titulo: string | null;
  prioridad: Prioridad;
  hora_inicio: string | null;
  hora_fin: string | null;
  observacion: string | null;
  insumos: { insumo_id: number; nombre: string; unidad: string; planificado: number; usado: number | null }[];
}

export type EstadoRegistro = "REGISTRADO" | "VALIDADO" | "ANULADO";

/** Resultado que devolvió un estudiante (tabla registros), con sus datos ya etiquetados. */
export interface Resultado {
  id: number;
  tarea_id: number;
  estado: EstadoRegistro;
  descripcion: string | null;
  /** Planta del registro (una fila por tarea y planta); null = registro de toda la tarea. */
  planta_id: number | null;
  codigo_planta: string | null;
  fecha_registro: string;
  datos: { campo: string; etiqueta: string; unidad: string | null; valor: string | number }[];
  /** Datos obligatorios del tipo que no se llenaron. */
  faltan: string[];
  estado_tarea: EstadoTarea;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  fecha_finalizacion: string | null;
  planificacion_id: number | null;
  titulo: string | null;
  tipo: string;
  color: string | null;
  lote_id: number;
  lote: string;
  usuario_id: number;
  estudiante: string;
  plantas: PlantaDeActividad[];
  insumos: { nombre: string; unidad: string; usado: number }[];
  /** Última validación o anulación (con su motivo), de auditoria. */
  ultima_revision: string | null;
  /** Fotos de evidencia de la tarea (v13); sin la v13 en la base llegan vacías. */
  evidencia?: EvidenciaTarea;
}

/** Ficha de una foto de evidencia (el archivo se pide aparte con la sesión). */
export interface Foto {
  id: number;
  uuid: string;
  tarea_id: number | null;
  registro_id: number | null;
  codigo_planta: string | null;
  afectacion_evento_id: number | null;
  usuario_id: number;
  ancho: number;
  alto: number;
  tamano_bytes: number;
  tomada_en: string | null;
  subida_en: string;
  oculta: boolean;
  motivo_ocultar: string | null;
  /** Cuenta para el mínimo (visible y no es de un registro anulado). */
  cuenta: boolean;
  url: string;
  url_miniatura: string;
}

export interface EvidenciaTarea {
  fotos_minimas: number;
  fotos_visibles: number;
  fotos_faltantes: number;
  /** v14: la actividad marcó plantas; cada foto va con su planta y el máximo es por planta. */
  fotos_por_planta?: boolean;
  /** Máximo por tarea (5), o null si es por planta. */
  fotos_maximas?: number | null;
  /** Máximo por planta (2) si fotos_por_planta. */
  fotos_maximas_planta?: number | null;
  fotos: Foto[];
}

export interface DetalleLote {
  lote: Lote;
  porTipo: { tipo: string; color: string | null; finalizadas: number; pendientes: number }[];
  insumos: { nombre: string; unidad: string; planificado: number; usado: number }[];
  historial: {
    id: number;
    tipo: string;
    color: string | null;
    estado: EstadoTarea;
    fecha_inicio: string | null;
    fecha_fin: string | null;
    responsable: string;
  }[];
  proximas: { id: number; titulo: string; fecha: string; tipo: string; color: string | null }[];
}

export interface MovimientoInsumo {
  id: number;
  tipo: "ENTRADA" | "SALIDA" | "AJUSTE";
  cantidad: number;
  observacion: string | null;
  fecha: string;
  usuario: string | null;
  tarea_id: number | null;
}

// ---------------------------------------------------------------- reportes

/** Situación de una tarea en los reportes (la calcula el sistema). */
export type Situacion = "A_TIEMPO" | "CON_ATRASO" | "SIN_FECHA" | "VENCIDA" | "EN_CURSO" | "CANCELADA";

export interface Conteo {
  total: number;
  a_tiempo: number;
  con_atraso: number;
  sin_fecha: number;
  vencidas: number;
  en_curso: number;
  canceladas: number;
  terminadas: number;
  /** Terminadas con el resultado validado por el docente. */
  validadas: number;
  /** Terminadas sobre las que ya debían estar hechas; null si no hay. */
  cumplimiento: number | null;
  /** A tiempo sobre las terminadas con fecha conocida; null si no hay. */
  puntualidad: number | null;
}

/** Seguimiento de tareas: cada actividad con cómo va cada estudiante. */
export interface SeguimientoEstudiante {
  tarea_id: number;
  estudiante_id: number;
  nombre: string;
  estado: EstadoTarea;
  situacion: Situacion;
  finalizada: string | null;
  por_revisar: number;
  validados: number;
  anulados: number;
  plantas_registradas: number;
  ultimo_registro: string | null;
  fotos_minimas: number;
  fotos_visibles: number;
}

export interface ResumenSeguimiento {
  tareas: number;
  pendientes: number;
  en_proceso: number;
  terminadas: number;
  vencidas: number;
  por_revisar: number;
}

export interface SeguimientoActividad {
  planificacion_id: number | null;
  actividad: string;
  tipo: string;
  color: string | null;
  app_registro: "PRODUCCION" | "SANIDAD";
  lote_id: number;
  lote: string;
  fecha_inicio: string;
  fecha: string;
  hora_inicio: string | null;
  prioridad: Prioridad;
  curso: string | null;
  creado_por: string | null;
  plantas_objetivo: number | null;
  abierta: boolean;
  resumen: ResumenSeguimiento;
  estudiantes: SeguimientoEstudiante[];
}

export interface Seguimiento {
  limitado: boolean;
  resumen: ResumenSeguimiento & { actividades: number };
  actividades: SeguimientoActividad[];
}

export interface FiltroReporte {
  desde: string;
  hasta: string;
  lote_id?: number;
  curso_id?: number;
  tipo_tarea_id?: number;
  /** Solo el historial: texto en título, lote, tipo, estudiante, planta u observación. */
  busqueda?: string;
}

/** Una fila del historial de actividades (una tarea de un estudiante). */
export interface FilaHistorial {
  tarea_id: number;
  planificacion_id: number | null;
  actividad: string;
  tipo: string;
  color: string | null;
  app_registro: "PRODUCCION" | "SANIDAD";
  lote_id: number;
  lote: string;
  fecha_inicio: string;
  fecha: string;
  finalizada: string | null;
  estado: string;
  situacion: Situacion;
  prioridad: Prioridad;
  estudiante_id: number;
  responsable: string;
  observacion: string | null;
  registros: {
    id: number;
    planta: string | null;
    estado: "REGISTRADO" | "VALIDADO" | "ANULADO";
    fecha: string | null;
    descripcion: string | null;
    motivo_anulacion: string | null;
  }[];
}

export interface ReporteHistorial {
  /** true si hay más de 500 filas (solo se devuelven las 500 más recientes). */
  limitado: boolean;
  filas: FilaHistorial[];
}

/** Tipo de actividad tal como se configura (activos e inactivos). */
export interface TipoConfig {
  id: number;
  nombre: string;
  descripcion: string | null;
  color: string | null;
  consume_insumos: boolean;
  app_registro: "PRODUCCION" | "SANIDAD";
  fotos_minimas: number;
  estado: "ACTIVO" | "INACTIVO";
  campos: { campo: string; etiqueta: string; unidad: string | null; obligatorio: boolean }[];
  actividades: number;
  tareas: number;
  recomendaciones: number;
}

export interface ResultadoBusqueda {
  terrenos: { id: number; codigo: string; nombre: string; estado: string }[];
  lotes: { id: number; codigo_lote: string; nombre_lote: string; etapa: Etapa; estado: string }[];
  plantas: { id: number; codigo_planta: string; estado_planta: string; lote_id: number; lote: string }[];
  actividades: { id: number; titulo: string; fecha: string; estado: string; tipo: string; color: string | null; lote: string }[];
  insumos: { id: number; nombre: string; categoria: string; unidad: string; stock_actual: number; estado: string }[];
  cursos: { id: number; nombre: string; periodo: string; paralelo: string | null }[];
  estudiantes: { id: number; nombre: string; correo: string }[];
}

export interface ReporteCumplimiento {
  resumen: Conteo & { actividades_sin_asignar: number | null };
  por_lote: (Conteo & { lote_id: number; lote: string })[];
  por_tipo: (Conteo & { tipo: string; color: string | null })[];
  por_prioridad: (Conteo & { prioridad: Prioridad })[];
}

export interface ReporteInsumos {
  insumos: {
    id: number;
    nombre: string;
    categoria: CategoriaInsumo;
    unidad: string;
    estado: "ACTIVO" | "INACTIVO";
    stock_actual: number;
    stock_minimo: number;
    planificado: number;
    usado: number;
    entradas: number;
    ajustes: number;
  }[];
  por_lote: { lote: string; insumo: string; unidad: string; planificado: number; usado: number }[];
}

export type EstadoAfectacion = "ABIERTA" | "EN_SEGUIMIENTO" | "RESUELTA" | "ANULADA";

/** Tratamiento o seguimiento que Sanidad registró sobre una afectación. */
export interface EventoAfectacion {
  id: number;
  tipo_evento: "TRATAMIENTO" | "SEGUIMIENTO";
  fecha: string;
  tarea_id: number | null;
  insumo: string | null;
  dosis: number | null;
  dosis_unidad: string | null;
  resultado: string | null;
  severidad: string | null;
  observacion: string | null;
  estado: string;
  registrado_por: string | null;
  /** Fotos de evidencia del evento (v13; vacío si no hay). */
  fotos?: Foto[];
}

/** Afectación que registró Sanidad (bitácora fito_afectaciones de Abad; el ERP solo la lee). */
export interface Afectacion {
  id: number;
  tarea_id: number | null;
  planta_id: number;
  codigo_planta: string;
  fila: number | null;
  columna: number | null;
  lote_id: number;
  lote: string;
  tipo: "ENFERMEDAD" | "PLAGA" | string | null;
  nombre: string | null;
  fecha_deteccion: string;
  severidad: string | null;
  observacion: string | null;
  estado: EstadoAfectacion;
  /** REGISTRADO / VALIDADO / ANULADO de la detección. */
  estado_registro: string;
  fecha_resolucion: string | null;
  fecha_ultimo_evento: string;
  ultimo_resultado: string | null;
  tratamientos: number;
  /** Abierta o en seguimiento. */
  activa: boolean;
  registrado_por: string | null;
  eventos: EventoAfectacion[];
  /** Fotos de la detección (v13; vacío si no hay). */
  fotos?: Foto[];
}

export interface DiaReinspeccion {
  severidad: "LEVE" | "MODERADA" | "SEVERA";
  dias: number;
}

/** disponible = false mientras Sanidad no tenga su tabla en la base. */
export interface Afectaciones {
  disponible: boolean;
  afectaciones: Afectacion[];
}

export interface ReporteLote {
  lote: Pick<
    Lote,
    | "id"
    | "codigo_lote"
    | "nombre_lote"
    | "ubicacion"
    | "area_hectareas"
    | "etapa"
    | "estado"
    | "cantidad_arboles"
    | "variedad"
    | "fecha_siembra"
    | "fecha_siembra_estimada"
    | "edad_meses"
  >;
  resumen: Conteo;
  sanidad: Afectaciones;
  /** Temperatura y humedad del suelo por semana (sensores de Monitoreo ambiental). */
  ambiente: { disponible: boolean; semanas: SemanaAmbiente[] };
  actividades: {
    id: number;
    titulo: string;
    fecha: string;
    fecha_fin: string | null;
    estado: "ACTIVA" | "CANCELADA";
    prioridad: Prioridad;
    tipo: string;
    color: string | null;
    recomendacion: string | null;
    asignados: { nombre: string; situacion: Situacion; finalizada: string | null }[];
    insumos: { nombre: string; unidad: string; planificado: number; usado: number }[];
  }[];
  tareas_sueltas: {
    id: number;
    fecha_inicio: string | null;
    fecha_fin: string | null;
    tipo: string;
    color: string | null;
    responsable: string;
    situacion: Situacion;
    observacion: string | null;
  }[];
}

export type ReporteEstudiantes = (Conteo & {
  id: number;
  nombres: string;
  apellidos: string;
  cedula: string;
  carrera: string | null;
})[];

export type ReporteRecomendaciones = {
  id: number;
  titulo: string;
  tipo: string;
  color: string | null;
  prioridad: Prioridad;
  activo: boolean;
  fuente: string | null;
  planificadas: number;
  canceladas: number;
  descartadas: number;
  motivos: string[];
}[];

const consulta = (f: FiltroReporte) => {
  const params = new URLSearchParams({ desde: f.desde, hasta: f.hasta });
  if (f.lote_id) params.set("lote_id", String(f.lote_id));
  if (f.curso_id) params.set("curso_id", String(f.curso_id));
  if (f.tipo_tarea_id) params.set("tipo_tarea_id", String(f.tipo_tarea_id));
  if (f.busqueda) params.set("busqueda", f.busqueda);
  return params.toString();
};

const consultaPanel = (f: FiltroPanel) => {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v !== undefined && v !== "") params.set(k, String(v));
  const q = params.toString();
  return q ? `?${q}` : "";
};

// ---------------------------------------------------------------- llamadas

export const agro = {
  perfil: () => apiFetch<PerfilSesion>("/auth/me"),
  panel: (f: FiltroPanel = {}) => api<Panel>(`/panel${consultaPanel(f)}`),
  buscar: (q: string) => api<ResultadoBusqueda>(`/buscar?${new URLSearchParams({ q })}`),
  tiposConfig: () => api<TipoConfig[]>("/configuracion/tipos-tarea"),
  guardarTipo: (datos: Record<string, unknown>, id?: number) =>
    api<{ id: number }>(id ? `/configuracion/tipos-tarea/${id}` : "/configuracion/tipos-tarea", id ? "PUT" : "POST", datos),
  catalogos: () => api<Catalogos>("/catalogos"),
  estudiantes: (filtro: { busqueda?: string; carrera_id?: number; curso_id?: number }) => {
    const params = new URLSearchParams();
    Object.entries(filtro).forEach(([k, v]) => v !== undefined && v !== "" && params.set(k, String(v)));
    return api<Estudiante[]>(`/estudiantes?${params}`);
  },
  misTareas: () => api<MiTarea[]>("/mis-tareas"),
  estadoTarea: (id: number, estado: EstadoTarea) => api(`/tareas/${id}/estado`, "PATCH", { estado }),
  consumo: (id: number, insumo_id: number, cantidad_usada: number) =>
    api(`/tareas/${id}/insumos`, "POST", { insumo_id, cantidad_usada }),

  lotes: () => api<Lote[]>("/lotes"),
  lote: (id: number) => api<DetalleLote>(`/lotes/${id}`),
  sensores: (dias: number, loteId?: number) =>
    api<DatosSensores>(`/sensores?dias=${dias}${loteId ? `&lote_id=${loteId}` : ""}`),
  condicionesLote: (id: number, dias = 7) => api<CondicionesLote>(`/lotes/${id}/condiciones?dias=${dias}`),
  plantas: (id: number) => api<Planta[]>(`/lotes/${id}/plantas`),
  guardarLote: (datos: Record<string, unknown>, id?: number) =>
    api<Lote>(id ? `/lotes/${id}` : "/lotes", id ? "PUT" : "POST", datos),
  actualizarPlanta: (id: number, datos: { estado_planta?: EstadoPlanta; fecha_siembra?: string }) =>
    api<Planta>(`/plantas/${id}`, "PATCH", datos),

  terrenos: (retirados = false) => api<Terreno[]>(`/terrenos?retirados=${retirados}`),
  terreno: (id: number) => api<DetalleTerreno>(`/terrenos/${id}`),
  siguienteCodigoTerreno: () => api<{ codigo: string }>("/terrenos/siguiente-codigo"),
  guardarTerreno: (datos: Record<string, unknown>, id?: number) =>
    api<DetalleTerreno>(id ? `/terrenos/${id}` : "/terrenos", id ? "PUT" : "POST", datos),
  repartirTerreno: (id: number, datos: Record<string, unknown>) =>
    api<DetalleTerreno>(`/terrenos/${id}/repartir`, "POST", datos),
  retirarTerreno: (id: number, motivo: string) =>
    api<DetalleTerreno>(`/terrenos/${id}/retirar`, "PATCH", { motivo }),
  eliminarTerreno: (id: number) => api<{ eliminado: boolean }>(`/terrenos/${id}`, "DELETE"),

  planificaciones: (desde: string, hasta: string) =>
    api<Planificacion[]>(`/planificaciones?desde=${desde}&hasta=${hasta}`),
  planificacion: (id: number) => api<Planificacion>(`/planificaciones/${id}`),
  sugerencias: (desde: string, hasta: string) =>
    api<Sugerencia[]>(`/planificaciones/sugerencias?desde=${desde}&hasta=${hasta}`),
  descartar: (s: Sugerencia, motivo?: string) =>
    api("/planificaciones/sugerencias/descartar", "POST", {
      lote_id: s.lote_id,
      recomendacion_id: s.recomendacion_id,
      fecha: s.fecha,
      motivo,
    }),
  crearPlanificacion: (datos: Record<string, unknown>) =>
    api<{ creadas: number; ids: number[]; planificacion: Planificacion }>("/planificaciones", "POST", datos),
  actualizarPlanificacion: (id: number, datos: Record<string, unknown>) =>
    api<Planificacion>(`/planificaciones/${id}`, "PUT", datos),
  asignar: (id: number, estudiantes: number[], curso_id?: number) =>
    api<Planificacion>(`/planificaciones/${id}/asignaciones`, "PUT", { estudiantes, curso_id }),
  cancelar: (id: number, serie: boolean) =>
    api<{ canceladas: number; tareas_canceladas: number; terminadas: number }>(`/planificaciones/${id}/cancelar?serie=${serie}`, "PATCH"),

  insumos: () => api<Insumo[]>("/insumos"),
  guardarInsumo: (datos: Record<string, unknown>, id?: number) =>
    api<Insumo>(id ? `/insumos/${id}` : "/insumos", id ? "PUT" : "POST", datos),
  movimiento: (id: number, datos: { tipo: "ENTRADA" | "AJUSTE"; cantidad: number; observacion?: string }) =>
    api<Insumo>(`/insumos/${id}/movimientos`, "POST", datos),
  movimientos: (id: number) => api<MovimientoInsumo[]>(`/insumos/${id}/movimientos`),

  cursos: () => api<Curso[]>("/cursos"),
  carreras: () => api<{ id: number; nombre: string }[]>("/cursos/carreras"),
  guardarCurso: (datos: Record<string, unknown>, id?: number) =>
    api<Curso>(id ? `/cursos/${id}` : "/cursos", id ? "PUT" : "POST", datos),
  inscritos: (id: number) => api<Estudiante[]>(`/cursos/${id}/estudiantes`),
  inscribir: (id: number, estudiantes: number[]) =>
    api<Estudiante[]>(`/cursos/${id}/estudiantes`, "PUT", { estudiantes }),

  reportes: {
    cumplimiento: (f: FiltroReporte) => api<ReporteCumplimiento>(`/reportes/cumplimiento?${consulta(f)}`),
    insumos: (f: FiltroReporte) => api<ReporteInsumos>(`/reportes/insumos?${consulta(f)}`),
    lote: (f: FiltroReporte) => api<ReporteLote>(`/reportes/lote?${consulta(f)}`),
    estudiantes: (f: FiltroReporte) => api<ReporteEstudiantes>(`/reportes/estudiantes?${consulta(f)}`),
    recomendaciones: (f: FiltroReporte) => api<ReporteRecomendaciones>(`/reportes/recomendaciones?${consulta(f)}`),
    historial: (f: FiltroReporte) => api<ReporteHistorial>(`/reportes/historial?${consulta(f)}`),
  },

  seguimiento: (f: FiltroReporte & { estado?: "ABIERTAS" | "TODAS"; mias?: boolean }) => {
    const params = new URLSearchParams(consulta(f));
    if (f.estado) params.set("estado", f.estado);
    if (f.mias) params.set("mias", "true");
    return api<Seguimiento>(`/seguimiento?${params}`);
  },

  resultados: (filtro: { estado?: EstadoRegistro; planificacion_id?: number; lote_id?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filtro).forEach(([k, v]) => v !== undefined && params.set(k, String(v)));
    return api<Resultado[]>(`/resultados?${params}`);
  },
  afectaciones: (filtro: { lote_id?: number; planificacion_id?: number }) => {
    const params = new URLSearchParams();
    Object.entries(filtro).forEach(([k, v]) => v !== undefined && params.set(k, String(v)));
    return api<Afectaciones>(`/afectaciones?${params}`);
  },
  porRevisar: () => api<{ por_revisar: number }>("/resultados/por-revisar"),
  validarRegistro: (id: number, estado: EstadoRegistro, motivo?: string) =>
    api<Resultado>(`/registros/${id}/validacion`, "PATCH", { estado, motivo }),
  /** Valida o anula todos los registros por revisar de una tarea (uno por planta). */
  validarTarea: (tareaId: number, estado: Exclude<EstadoRegistro, "REGISTRADO">, motivo?: string) =>
    api<Resultado[]>(`/tareas/${tareaId}/registros/validacion`, "PATCH", { estado, motivo }),

  /** Archivo de una foto de evidencia como Blob, con la sesión (`ruta` = url o url_miniatura de la ficha). */
  fotoArchivo: (ruta: string) => apiBlob(ruta),
  ocultarFoto: (id: number, oculta: boolean, motivo?: string) =>
    api<Foto>(`/evidencias/${id}/ocultar`, "PATCH", { oculta, motivo }),

  recomendaciones: () => api<Recomendacion[]>("/recomendaciones"),
  diasReinspeccion: () => api<DiaReinspeccion[]>("/recomendaciones/reinspeccion"),
  guardarDiasReinspeccion: (dias: DiaReinspeccion[]) =>
    api<DiaReinspeccion[]>("/recomendaciones/reinspeccion", "PUT", { dias }),
  guardarRecomendacion: (datos: Record<string, unknown>, id?: number) =>
    api<Recomendacion>(id ? `/recomendaciones/${id}` : "/recomendaciones", id ? "PUT" : "POST", datos),
};
