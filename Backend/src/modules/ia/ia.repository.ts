import { AppError } from '../../errors/app-error.js';
import type { SqlConnection } from '../../security/repository.js';
import { categoriaSql, moduleSql } from '../bitacora/bitacora.repository.js';
import type { ArgumentosGuia, ArgumentosPeriodoOpcional, ArgumentosRecaudacion, PeriodoPredefinido } from './ia.catalogo.js';
import { guia, type TemaGuia } from './ia.guia.js';

/**
 * Consultas de solo lectura del asistente de IA. Todas son SELECT fijos, parametrizados y filtrados por la junta
 * autorizada que resuelve el servidor (nunca la que diga el modelo). Reutilizan las reglas vigentes del sistema:
 * morosidad de vw_reporte_morosos (V61, igual que el dashboard) y pagos válidos = registrados y no rechazados.
 */

export type ResumenAbonados = {
  totalAbonados: number; activos: number; inactivos: number;
  /** Porcentajes con un decimal, calculados en SQL; null si no hay abonados. */
  porcentajeActivos: string | null; porcentajeInactivos: string | null;
  conexiones: { total: number; solicitadas: number; activas: number; suspendidas: number; canceladas: number };
  fechaCorte: string;
};

export type EstadoCuentas = {
  /** Población evaluada: conexiones activas o suspendidas (las que generan mensualidades). */
  poblacionEvaluada: number; alDia: number; enMora: number;
  porcentajeAlDia: string | null; porcentajeMora: string | null;
  /** Conexiones en mora que alcanzan el umbral de suspensión de la junta. */
  debenSuspenderse: number;
  deudaMensualidades: string;
  fechaCorte: string;
};

export type Recaudacion = {
  desde: string; hasta: string; periodo: PeriodoPredefinido | 'rango';
  totalRecaudado: string; pagosValidos: number;
  porMetodo: { metodo: string; pagos: number; total: string }[];
  /** Pagos del período aún pendientes de verificar: cuentan en el total (no están rechazados). */
  pendientesVerificacion: number;
  fechaCorte: string;
};

type Rango = { desde: string; hasta: string; periodo: PeriodoPredefinido | 'rango' };
type Cantidad = { cantidad: number };

/** IA-04. Pendiente = abierto o en proceso, a hoy. Lo del período se mide por fecha civil de Honduras. */
export type ResumenReclamos = Rango & {
  estados: { abiertos: number; enProceso: number; resueltos: number; rechazados: number };
  pendientesPorCategoria: (Cantidad & { categoria: string })[];
  pendientesPorTipo: (Cantidad & { tipo: string })[];
  registradosEnPeriodo: number;
  registradosPorTipo: (Cantidad & { tipo: string })[];
  atendidosEnPeriodo: number;
  /** Días promedio entre registro y respuesta de los atendidos en el período, un decimal; null si no hubo. */
  promedioDiasRespuesta: string | null;
  /** Días que lleva el pendiente más antiguo; null si no hay pendientes. */
  pendienteMasAntiguoDias: number | null;
  fechaCorte: string;
};

/** IA-05. Misma regla que la pantalla «Pagos por verificar» (vw_pagos_sin_verificar). */
export type PagosPorVerificar = {
  pendientes: number; totalPendiente: string;
  porMetodo: { metodo: string; pagos: number; total: string }[];
  masAntiguoDias: number | null; masDe7Dias: number;
  fechaCorte: string;
};

/** IA-06. */
export type ResumenSuspensiones = Rango & {
  suspendidasAhora: number;
  /** Suspensiones sin fecha de reconexión. */
  sinReconectar: number;
  /** Conexiones activas que ya alcanzan el umbral de mora de la junta (vw_reporte_morosos.candidata_suspension). */
  activasParaSuspender: number;
  mesesParaSuspender: number;
  suspensionesEnPeriodo: number;
  reconexionesEnPeriodo: number;
  fechaCorte: string;
};

/** IA-07. Saldo como en «Cuentas»: saldo inicial + movimientos registrados; ingresos y gastos como en «Informes». */
export type ResumenFinanciero = Rango & {
  cuentas: { nombre: string; tipo: string; saldo: string }[];
  saldoTotal: string;
  ingresos: string; egresos: string; resultado: string; movimientos: number;
  gastosPorCategoria: { categoria: string; movimientos: number; total: string }[];
  ingresosPorCategoria: { categoria: string; movimientos: number; total: string }[];
  fechaCorte: string;
};

/** IA-08. Estados de vw_conciliaciones (vigente, desactualizada, reemplazada). */
export type EstadoConciliaciones = {
  /** Conciliaciones no reemplazadas. */
  total: number; vigentes: number; desactualizadas: number; reemplazadas: number; conDiferencia: number;
  ultima: null | {
    tipoOrigen: 'cuenta' | 'banco'; origen: string | null; desde: string; hasta: string; generadaEl: string;
    estado: string; diferenciaTotal: string | null; cuadra: boolean | null;
  };
  fechaCorte: string;
};

/** IA-09. `reglas` es null si la cuenta no tiene juntas.ver. */
export type TarifasYReglas = {
  tarifas: { tipo: string; terceraEdad: boolean; cisterna: boolean; montoMensual: string | null; vigenteDesde: string | null; conexiones: number }[];
  conexionesSinTarifa: number;
  sectores: number; calles: number;
  reglas: null | { diaVencimiento: number; mesesParaSuspender: number; costoReconexion: string; costoConexionNueva: string; edadTerceraEdad: number };
  fechaCorte: string;
};

/** IA-10. `invitaciones` es null si la cuenta no tiene invitaciones.ver. El superadministrador no cuenta como miembro. */
export type ResumenUsuarios = {
  usuarios: { total: number; activos: number; inactivos: number; activosSinRol: number };
  porRol: { rol: string; usuarios: number }[];
  invitaciones: null | { pendientes: number; vencidas: number; aceptadas: number; revocadas: number };
  fechaCorte: string;
};

/** IA-11. Misma clasificación de módulo y categoría que la pantalla Bitácora. */
export type ActividadBitacora = Rango & {
  totalEventos: number; personas: number;
  porModulo: { modulo: string; eventos: number }[];
  porCategoria: { sesion: number; creacion: number; edicion: number; anulacion: number };
  /** Fecha y hora civil de Honduras del último evento del período (AAAA-MM-DD HH:MM). */
  ultimoEvento: string | null;
  fechaCorte: string;
};

/** IA-12. */
export type GuiaUso = {
  tema: TemaGuia; titulo: string; ubicacion: string; pasos: string[]; notas: string[];
  permisoNombre: string | null;
  /** Si la cuenta que pregunta tiene el permiso que exige la tarea (true cuando no exige ninguno). */
  tienesPermiso: boolean;
};

const ZONA = `'America/Tegucigalpa'`;
const MAX_DIAS_RANGO = 3660;

function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
function diasEntre(desde: string, hasta: string): number {
  return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000);
}

/** Resuelve un período relativo a `hoy` (fecha civil de Honduras, AAAA-MM-DD). Semanas de lunes a domingo. */
export function resolverPeriodo(periodo: PeriodoPredefinido, hoy: string): { desde: string; hasta: string } {
  const [anio, mes] = [Number(hoy.slice(0, 4)), Number(hoy.slice(5, 7))];
  const diaSemana = (new Date(`${hoy}T00:00:00Z`).getUTCDay() + 6) % 7; // lunes = 0
  const lunes = sumarDias(hoy, -diaSemana);
  const inicioMes = `${hoy.slice(0, 7)}-01`;
  const mesAnterior = mes === 1 ? `${anio - 1}-12-01` : `${anio}-${String(mes - 1).padStart(2, '0')}-01`;
  switch (periodo) {
    case 'hoy': return { desde: hoy, hasta: hoy };
    case 'ayer': { const ayer = sumarDias(hoy, -1); return { desde: ayer, hasta: ayer }; }
    case 'esta_semana': return { desde: lunes, hasta: hoy };
    case 'semana_pasada': return { desde: sumarDias(lunes, -7), hasta: sumarDias(lunes, -1) };
    case 'este_mes': return { desde: inicioMes, hasta: hoy };
    case 'mes_anterior': return { desde: mesAnterior, hasta: sumarDias(inicioMes, -1) };
    case 'este_anio': return { desde: `${anio}-01-01`, hasta: hoy };
    case 'anio_anterior': return { desde: `${anio - 1}-01-01`, hasta: `${anio - 1}-12-31` };
  }
}

/** Rango final validado: nunca futuro ni mayor a ~10 años. Lo resuelve el servidor, no el modelo. */
export function rangoRecaudacion(a: ArgumentosRecaudacion, hoy: string): { desde: string; hasta: string; periodo: PeriodoPredefinido | 'rango' } {
  const rango = a.periodo ? resolverPeriodo(a.periodo, hoy) : { desde: a.desde!, hasta: a.hasta! };
  if (rango.desde > rango.hasta) throw new AppError('BAD_REQUEST', 'La fecha inicial es posterior a la final');
  if (rango.hasta > hoy) throw new AppError('BAD_REQUEST', `La fecha final no puede ser futura (hoy es ${hoy})`);
  if (diasEntre(rango.desde, rango.hasta) > MAX_DIAS_RANGO) throw new AppError('BAD_REQUEST', 'El rango no puede superar diez años');
  return { ...rango, periodo: a.periodo ?? 'rango' };
}

/** Período opcional: sin período ni fechas, el mes actual. Mismas validaciones que la recaudación. */
export function rangoPeriodo(a: ArgumentosPeriodoOpcional, hoy: string): Rango {
  if (a.periodo === undefined && a.desde === undefined && a.hasta === undefined) return rangoRecaudacion({ periodo: 'este_mes' }, hoy);
  return rangoRecaudacion(a as ArgumentosRecaudacion, hoy);
}

/** IA-12: sin base de datos; solo dice si el permiso de la tarea está entre los de la cuenta. */
export function guiaDeUso(args: ArgumentosGuia, permisos: ReadonlySet<string>): GuiaUso {
  const e = guia[args.tema];
  return { tema: args.tema, titulo: e.titulo, ubicacion: e.ubicacion, pasos: [...e.pasos], notas: [...e.notas],
    permisoNombre: e.permisoNombre, tienesPermiso: e.permiso === null || permisos.has(e.permiso) };
}

export class PostgresIaRepository {
  constructor(private readonly connection: SqlConnection) {}

  async hoy(): Promise<string> {
    return (await this.connection.query<{ hoy: string }>('SELECT public.fn_hoy()::text AS hoy')).rows[0]!.hoy;
  }

  /** IA-01. */
  async resumenAbonados(juntaId: number): Promise<ResumenAbonados> {
    const fila = (await this.connection.query<{
      total: number; activos: number; inactivos: number; pActivos: string | null; pInactivos: string | null;
      cTotal: number; cSolicitadas: number; cActivas: number; cSuspendidas: number; cCanceladas: number; fechaCorte: string;
    }>(`
      WITH a AS (
        SELECT count(*)::int AS total,
          count(*) FILTER (WHERE estado='activo')::int AS activos,
          count(*) FILTER (WHERE estado='inactivo')::int AS inactivos
        FROM public.abonados WHERE junta_id=$1
      ), c AS (
        SELECT count(*)::int AS total,
          count(*) FILTER (WHERE estado='solicitada')::int AS solicitadas,
          count(*) FILTER (WHERE estado='activa')::int AS activas,
          count(*) FILTER (WHERE estado='suspendida')::int AS suspendidas,
          count(*) FILTER (WHERE estado='cancelada')::int AS canceladas
        FROM public.conexiones WHERE junta_id=$1
      )
      SELECT a.total, a.activos, a.inactivos,
        CASE WHEN a.total > 0 THEN round(a.activos * 100.0 / a.total, 1)::text END AS "pActivos",
        CASE WHEN a.total > 0 THEN round(a.inactivos * 100.0 / a.total, 1)::text END AS "pInactivos",
        c.total AS "cTotal", c.solicitadas AS "cSolicitadas", c.activas AS "cActivas", c.suspendidas AS "cSuspendidas", c.canceladas AS "cCanceladas",
        public.fn_hoy()::text AS "fechaCorte"
      FROM a CROSS JOIN c`, [juntaId])).rows[0]!;
    return {
      totalAbonados: fila.total, activos: fila.activos, inactivos: fila.inactivos,
      porcentajeActivos: fila.pActivos, porcentajeInactivos: fila.pInactivos,
      conexiones: { total: fila.cTotal, solicitadas: fila.cSolicitadas, activas: fila.cActivas, suspendidas: fila.cSuspendidas, canceladas: fila.cCanceladas },
      fechaCorte: fila.fechaCorte,
    };
  }

  /** IA-02: la morosidad sale de vw_reporte_morosos con el mismo filtro que el dashboard (V61). */
  async estadoCuentas(juntaId: number): Promise<EstadoCuentas> {
    const fila = (await this.connection.query<{
      poblacion: number; mora: number; suspender: number; deuda: string; fechaCorte: string;
    }>(`
      WITH p AS (SELECT count(*)::int AS n FROM public.conexiones WHERE junta_id=$1 AND estado IN ('activa','suspendida')),
      m AS (
        SELECT count(*)::int AS n, count(*) FILTER (WHERE v.candidata_suspension)::int AS suspender,
          COALESCE(sum(v.deuda_mensualidades),0)::numeric(14,2)::text AS deuda
        FROM public.vw_reporte_morosos v
        WHERE v.junta_id=$1 AND v.estado_conexion IN ('activa','suspendida') AND v.meses_adeudados > 0
      )
      SELECT p.n AS poblacion, m.n AS mora, m.suspender, m.deuda, public.fn_hoy()::text AS "fechaCorte" FROM p CROSS JOIN m`, [juntaId])).rows[0]!;
    const alDia = Math.max(fila.poblacion - fila.mora, 0);
    const pct = (n: number) => fila.poblacion > 0 ? (Math.round(n * 1000 / fila.poblacion) / 10).toFixed(1) : null;
    return {
      poblacionEvaluada: fila.poblacion, alDia, enMora: fila.mora, porcentajeAlDia: pct(alDia), porcentajeMora: pct(fila.mora),
      debenSuspenderse: fila.suspender, deudaMensualidades: fila.deuda, fechaCorte: fila.fechaCorte,
    };
  }

  /** IA-03: pagos válidos = estado 'registrado' (no anulados) y verificación distinta de 'rechazado' (V61). */
  async recaudacion(juntaId: number, args: ArgumentosRecaudacion): Promise<Recaudacion> {
    const hoy = await this.hoy();
    const rango = rangoRecaudacion(args, hoy);
    const validos = `FROM public.pagos WHERE junta_id=$1 AND estado='registrado' AND estado_verificacion <> 'rechazado'
      AND fecha_pago >= $2::date AND fecha_pago <= $3::date`;
    const valores = [juntaId, rango.desde, rango.hasta];
    const total = (await this.connection.query<{ total: string; pagos: number; pendientes: number }>(`
      SELECT COALESCE(sum(total),0)::numeric(14,2)::text AS total, count(*)::int AS pagos,
        count(*) FILTER (WHERE estado_verificacion='pendiente')::int AS pendientes ${validos}`, valores)).rows[0]!;
    const porMetodo = (await this.connection.query<{ metodo: string; pagos: number; total: string }>(`
      SELECT metodo, count(*)::int AS pagos, sum(total)::numeric(14,2)::text AS total ${validos}
      GROUP BY metodo ORDER BY sum(total) DESC, metodo`, valores)).rows;
    return {
      desde: rango.desde, hasta: rango.hasta, periodo: rango.periodo, totalRecaudado: total.total, pagosValidos: total.pagos,
      porMetodo, pendientesVerificacion: total.pendientes, fechaCorte: hoy,
    };
  }

  /** IA-04: solo conteos; nunca descripción, respuesta, foto ni datos del formulario. */
  async reclamos(juntaId: number, args: ArgumentosPeriodoOpcional): Promise<ResumenReclamos> {
    const hoy = await this.hoy();
    const rango = rangoPeriodo(args, hoy);
    const v = [juntaId, rango.desde, rango.hasta];
    const atendido = `estado IN ('resuelto','rechazado') AND fecha_respuesta IS NOT NULL
      AND (fecha_respuesta AT TIME ZONE ${ZONA})::date BETWEEN $2::date AND $3::date`;
    const f = (await this.connection.query<{
      abiertos: number; enProceso: number; resueltos: number; rechazados: number; registrados: number; atendidos: number;
      promedio: string | null; antiguo: number | null;
    }>(`
      SELECT count(*) FILTER (WHERE estado='abierto')::int AS abiertos,
        count(*) FILTER (WHERE estado='en_proceso')::int AS "enProceso",
        count(*) FILTER (WHERE estado='resuelto')::int AS resueltos,
        count(*) FILTER (WHERE estado='rechazado')::int AS rechazados,
        count(*) FILTER (WHERE (fecha AT TIME ZONE ${ZONA})::date BETWEEN $2::date AND $3::date)::int AS registrados,
        count(*) FILTER (WHERE ${atendido})::int AS atendidos,
        round(avg(extract(epoch FROM fecha_respuesta - fecha)) FILTER (WHERE ${atendido}) / 86400, 1)::text AS promedio,
        (public.fn_hoy() - min((fecha AT TIME ZONE ${ZONA})::date) FILTER (WHERE estado IN ('abierto','en_proceso')))::int AS antiguo
      FROM public.reclamos WHERE junta_id=$1`, v)).rows[0]!;
    const pendientes = `FROM public.reclamos WHERE junta_id=$1 AND estado IN ('abierto','en_proceso')`;
    const porCategoria = (await this.connection.query<{ categoria: string; cantidad: number }>(
      `SELECT categoria, count(*)::int AS cantidad ${pendientes} GROUP BY categoria ORDER BY count(*) DESC, categoria`, [juntaId])).rows;
    const porTipo = (await this.connection.query<{ tipo: string; cantidad: number }>(
      `SELECT tipo, count(*)::int AS cantidad ${pendientes} GROUP BY tipo ORDER BY count(*) DESC, tipo`, [juntaId])).rows;
    const registradosPorTipo = (await this.connection.query<{ tipo: string; cantidad: number }>(
      `SELECT tipo, count(*)::int AS cantidad FROM public.reclamos
       WHERE junta_id=$1 AND (fecha AT TIME ZONE ${ZONA})::date BETWEEN $2::date AND $3::date
       GROUP BY tipo ORDER BY count(*) DESC, tipo`, v)).rows;
    return {
      ...rango,
      estados: { abiertos: f.abiertos, enProceso: f.enProceso, resueltos: f.resueltos, rechazados: f.rechazados },
      pendientesPorCategoria: porCategoria, pendientesPorTipo: porTipo,
      registradosEnPeriodo: f.registrados, registradosPorTipo, atendidosEnPeriodo: f.atendidos,
      promedioDiasRespuesta: f.promedio, pendienteMasAntiguoDias: f.antiguo, fechaCorte: hoy,
    };
  }

  /** IA-05: sin número de recibo, referencia ni conexión. */
  async pagosPorVerificar(juntaId: number): Promise<PagosPorVerificar> {
    const f = (await this.connection.query<{ pendientes: number; total: string; antiguo: number | null; mas7: number; fechaCorte: string }>(`
      SELECT count(*)::int AS pendientes, COALESCE(sum(total),0)::numeric(14,2)::text AS total,
        max(dias_pendiente)::int AS antiguo, count(*) FILTER (WHERE dias_pendiente > 7)::int AS mas7, public.fn_hoy()::text AS "fechaCorte"
      FROM public.vw_pagos_sin_verificar WHERE junta_id=$1`, [juntaId])).rows[0]!;
    const porMetodo = (await this.connection.query<{ metodo: string; pagos: number; total: string }>(`
      SELECT metodo, count(*)::int AS pagos, sum(total)::numeric(14,2)::text AS total
      FROM public.vw_pagos_sin_verificar WHERE junta_id=$1 GROUP BY metodo ORDER BY sum(total) DESC, metodo`, [juntaId])).rows;
    return { pendientes: f.pendientes, totalPendiente: f.total, porMetodo, masAntiguoDias: f.antiguo, masDe7Dias: f.mas7, fechaCorte: f.fechaCorte };
  }

  /** IA-06. suspensiones no tiene junta: se filtra por la conexión. */
  async suspensiones(juntaId: number, args: ArgumentosPeriodoOpcional): Promise<ResumenSuspensiones> {
    const hoy = await this.hoy();
    const rango = rangoPeriodo(args, hoy);
    const s = `FROM public.suspensiones s JOIN public.conexiones c ON c.conexion_id=s.conexion_id WHERE c.junta_id=$1`;
    const f = (await this.connection.query<Omit<ResumenSuspensiones, keyof Rango | 'fechaCorte'>>(`
      SELECT (SELECT count(*)::int FROM public.conexiones WHERE junta_id=$1 AND estado='suspendida') AS "suspendidasAhora",
        (SELECT count(*)::int ${s} AND s.fecha_reconexion IS NULL) AS "sinReconectar",
        (SELECT count(*)::int FROM public.vw_reporte_morosos v WHERE v.junta_id=$1 AND v.estado_conexion='activa' AND v.candidata_suspension) AS "activasParaSuspender",
        (SELECT meses_suspension::int FROM public.juntas WHERE junta_id=$1) AS "mesesParaSuspender",
        (SELECT count(*)::int ${s} AND s.fecha_suspension BETWEEN $2::date AND $3::date) AS "suspensionesEnPeriodo",
        (SELECT count(*)::int ${s} AND s.fecha_reconexion BETWEEN $2::date AND $3::date) AS "reconexionesEnPeriodo"`,
    [juntaId, rango.desde, rango.hasta])).rows[0]!;
    return { ...rango, ...f, fechaCorte: hoy };
  }

  /** IA-07: sin número de cuenta; el nombre es el alias, «Caja» o el banco. */
  async finanzas(juntaId: number, args: ArgumentosPeriodoOpcional): Promise<ResumenFinanciero> {
    const hoy = await this.hoy();
    const rango = rangoPeriodo(args, hoy);
    const cuentas = (await this.connection.query<{ nombre: string; tipo: string; saldo: string }>(`
      SELECT COALESCE(cb.alias, CASE WHEN cb.tipo='caja' THEN 'Caja' ELSE cb.banco END) AS nombre, cb.tipo,
        (cb.saldo_inicial + COALESCE((SELECT sum(CASE WHEN cf.tipo='ingreso' THEN m.monto ELSE -m.monto END)
          FROM public.movimientos m JOIN public.categorias_financieras cf ON cf.categoria_id=m.categoria_id
          WHERE m.cuenta_id=cb.cuenta_id AND m.estado='registrado'), 0))::numeric(14,2)::text AS saldo
      FROM public.cuentas_bancarias cb WHERE cb.junta_id=$1 AND cb.estado='activo'
      ORDER BY (cb.tipo='caja') DESC, nombre, cb.cuenta_id`, [juntaId])).rows;
    const saldoTotal = (await this.connection.query<{ total: string }>(`
      SELECT COALESCE(sum(cb.saldo_inicial + COALESCE((SELECT sum(CASE WHEN cf.tipo='ingreso' THEN m.monto ELSE -m.monto END)
          FROM public.movimientos m JOIN public.categorias_financieras cf ON cf.categoria_id=m.categoria_id
          WHERE m.cuenta_id=cb.cuenta_id AND m.estado='registrado'), 0)), 0)::numeric(14,2)::text AS total
      FROM public.cuentas_bancarias cb WHERE cb.junta_id=$1 AND cb.estado='activo'`, [juntaId])).rows[0]!.total;
    const v = [juntaId, rango.desde, rango.hasta];
    const periodo = `FROM public.vw_movimientos_financieros WHERE junta_id=$1 AND fecha BETWEEN $2::date AND $3::date`;
    const t = (await this.connection.query<{ ingresos: string; egresos: string; resultado: string; movimientos: number }>(`
      SELECT COALESCE(sum(monto) FILTER (WHERE tipo_movimiento='ingreso'),0)::numeric(14,2)::text AS ingresos,
        COALESCE(sum(monto) FILTER (WHERE tipo_movimiento='egreso'),0)::numeric(14,2)::text AS egresos,
        COALESCE(sum(CASE WHEN tipo_movimiento='ingreso' THEN monto ELSE -monto END),0)::numeric(14,2)::text AS resultado,
        count(*)::int AS movimientos ${periodo}`, v)).rows[0]!;
    const porCategoria = (tipo: 'ingreso' | 'egreso') => this.connection.query<{ categoria: string; movimientos: number; total: string }>(`
      SELECT categoria, count(*)::int AS movimientos, sum(monto)::numeric(14,2)::text AS total ${periodo} AND tipo_movimiento=$4
      GROUP BY categoria ORDER BY sum(monto) DESC, categoria LIMIT 8`, [...v, tipo]);
    return {
      ...rango, cuentas, saldoTotal, ...t,
      gastosPorCategoria: (await porCategoria('egreso')).rows, ingresosPorCategoria: (await porCategoria('ingreso')).rows, fechaCorte: hoy,
    };
  }

  /** IA-08. */
  async conciliaciones(juntaId: number): Promise<EstadoConciliaciones> {
    const f = (await this.connection.query<{ total: number; vigentes: number; desactualizadas: number; reemplazadas: number; conDiferencia: number; fechaCorte: string }>(`
      SELECT count(*) FILTER (WHERE estado<>'reemplazada')::int AS total,
        count(*) FILTER (WHERE estado='vigente')::int AS vigentes,
        count(*) FILTER (WHERE estado='desactualizada')::int AS desactualizadas,
        count(*) FILTER (WHERE estado='reemplazada')::int AS reemplazadas,
        count(*) FILTER (WHERE estado<>'reemplazada' AND diferencia_total IS NOT NULL AND diferencia_total<>0)::int AS "conDiferencia",
        public.fn_hoy()::text AS "fechaCorte"
      FROM public.vw_conciliaciones WHERE junta_id=$1`, [juntaId])).rows[0]!;
    const ultima = (await this.connection.query<NonNullable<EstadoConciliaciones['ultima']>>(`
      SELECT CASE WHEN v.cuenta_id IS NOT NULL THEN 'cuenta' ELSE 'banco' END AS "tipoOrigen",
        CASE WHEN v.cuenta_id IS NOT NULL THEN COALESCE(cb.alias, CASE WHEN cb.tipo='caja' THEN 'Caja' ELSE cb.banco END) ELSE v.banco END AS origen,
        v.fecha_desde::text AS desde, v.fecha_hasta::text AS hasta,
        (v.generado_en AT TIME ZONE ${ZONA})::date::text AS "generadaEl", v.estado,
        v.diferencia_total::numeric(14,2)::text AS "diferenciaTotal",
        CASE WHEN v.diferencia_total IS NULL THEN NULL ELSE v.diferencia_total = 0 END AS cuadra
      FROM public.vw_conciliaciones v LEFT JOIN public.cuentas_bancarias cb ON cb.cuenta_id=v.cuenta_id AND cb.junta_id=v.junta_id
      WHERE v.junta_id=$1 AND v.estado<>'reemplazada'
      ORDER BY v.generado_en DESC, v.conciliacion_id DESC LIMIT 1`, [juntaId])).rows[0] ?? null;
    return { total: f.total, vigentes: f.vigentes, desactualizadas: f.desactualizadas, reemplazadas: f.reemplazadas, conDiferencia: f.conDiferencia, ultima, fechaCorte: f.fechaCorte };
  }

  /** IA-09: tarifa vigente como vw_conexiones_tarifa (activa y dentro de su vigencia a fn_hoy) y tarifa efectiva por fn_tarifa_conexion. */
  async tarifasYReglas(juntaId: number, verReglas: boolean): Promise<TarifasYReglas> {
    const tarifas = (await this.connection.query<TarifasYReglas['tarifas'][number]>(`
      WITH ct AS (
        SELECT public.fn_tarifa_conexion(c.conexion_id) AS tipo FROM public.conexiones c WHERE c.junta_id=$1 AND c.estado IN ('activa','suspendida')
      )
      SELECT t.nombre AS tipo, t.requiere_tercera_edad AS "terceraEdad", t.requiere_cisterna AS cisterna,
        tf.monto_mensual::numeric(14,2)::text AS "montoMensual", tf.vigente_desde::text AS "vigenteDesde",
        (SELECT count(*)::int FROM ct WHERE ct.tipo=t.tipo_tarifa_id) AS conexiones
      FROM public.tipos_tarifa t
      LEFT JOIN LATERAL (
        SELECT x.monto_mensual, x.vigente_desde FROM public.tarifas x
        WHERE x.tipo_tarifa_id=t.tipo_tarifa_id AND x.estado='activa' AND public.fn_hoy() >= x.vigente_desde
          AND (x.vigente_hasta IS NULL OR public.fn_hoy() <= x.vigente_hasta)
        ORDER BY x.vigente_desde DESC LIMIT 1) tf ON true
      WHERE t.junta_id=$1 AND t.estado='activo' ORDER BY t.nombre`, [juntaId])).rows;
    const f = (await this.connection.query<{ sinTarifa: number; sectores: number; calles: number; fechaCorte: string }>(`
      SELECT (SELECT count(*)::int FROM public.conexiones c WHERE c.junta_id=$1 AND c.estado IN ('activa','suspendida') AND public.fn_tarifa_conexion(c.conexion_id) IS NULL) AS "sinTarifa",
        (SELECT count(*)::int FROM public.sectores WHERE junta_id=$1 AND estado='activo') AS sectores,
        (SELECT count(*)::int FROM public.calles ca JOIN public.sectores s ON s.sector_id=ca.sector_id WHERE s.junta_id=$1 AND s.estado='activo' AND ca.estado='activo') AS calles,
        public.fn_hoy()::text AS "fechaCorte"`, [juntaId])).rows[0]!;
    const reglas = !verReglas ? null : (await this.connection.query<NonNullable<TarifasYReglas['reglas']>>(`
      SELECT dia_vencimiento_mes::int AS "diaVencimiento", meses_suspension::int AS "mesesParaSuspender",
        costo_reconexion::numeric(14,2)::text AS "costoReconexion", costo_pegue::numeric(14,2)::text AS "costoConexionNueva",
        edad_tercera_edad::int AS "edadTerceraEdad"
      FROM public.juntas WHERE junta_id=$1`, [juntaId])).rows[0]!;
    return { tarifas, conexionesSinTarifa: f.sinTarifa, sectores: f.sectores, calles: f.calles, reglas, fechaCorte: f.fechaCorte };
  }

  /** IA-10: solo conteos; nunca nombres, usuarios, correos ni DNI. */
  async usuarios(juntaId: number, verInvitaciones: boolean): Promise<ResumenUsuarios> {
    const u = (await this.connection.query<ResumenUsuarios['usuarios'] & { fechaCorte: string }>(`
      WITH u AS (
        SELECT u.usuario_id, u.estado FROM public.usuarios u WHERE u.junta_id=$1
          AND NOT EXISTS (SELECT 1 FROM public.usuarios_roles ur JOIN public.roles r ON r.rol_id=ur.rol_id WHERE ur.usuario_id=u.usuario_id AND r.codigo='superadmin')
      )
      SELECT count(*)::int AS total, count(*) FILTER (WHERE estado='activo')::int AS activos,
        count(*) FILTER (WHERE estado='inactivo')::int AS inactivos,
        count(*) FILTER (WHERE estado='activo' AND NOT EXISTS (
          SELECT 1 FROM public.usuarios_roles ur JOIN public.roles r ON r.rol_id=ur.rol_id AND r.junta_id=ur.junta_id
          WHERE ur.usuario_id=u.usuario_id AND ur.junta_id=$1 AND r.estado='activo'))::int AS "activosSinRol",
        public.fn_hoy()::text AS "fechaCorte"
      FROM u`, [juntaId])).rows[0]!;
    const porRol = (await this.connection.query<{ rol: string; usuarios: number }>(`
      SELECT r.nombre AS rol, count(DISTINCT us.usuario_id) FILTER (WHERE us.estado='activo')::int AS usuarios
      FROM public.roles r
      LEFT JOIN public.usuarios_roles ur ON ur.rol_id=r.rol_id AND ur.junta_id=r.junta_id
      LEFT JOIN public.usuarios us ON us.usuario_id=ur.usuario_id
      WHERE r.junta_id=$1 AND r.estado='activo' AND r.codigo<>'superadmin'
      GROUP BY r.rol_id, r.nombre ORDER BY 2 DESC, r.nombre`, [juntaId])).rows;
    const invitaciones = !verInvitaciones ? null : (await this.connection.query<NonNullable<ResumenUsuarios['invitaciones']>>(`
      SELECT count(*) FILTER (WHERE estado='pendiente')::int AS pendientes, count(*) FILTER (WHERE estado='vencida')::int AS vencidas,
        count(*) FILTER (WHERE estado='aceptada')::int AS aceptadas, count(*) FILTER (WHERE estado='revocada')::int AS revocadas
      FROM public.vw_invitaciones WHERE junta_id=$1`, [juntaId])).rows[0]!;
    const { fechaCorte, ...usuarios } = u;
    return { usuarios, porRol, invitaciones, fechaCorte };
  }

  /** IA-11: solo conteos; sin nombres, IP ni detalle. Eventos de la junta (los globales del superadministrador no tienen junta). */
  async bitacora(juntaId: number, args: ArgumentosPeriodoOpcional): Promise<ActividadBitacora> {
    const hoy = await this.hoy();
    const rango = rangoPeriodo(args, hoy);
    const v = [juntaId, rango.desde, rango.hasta];
    const desde = `FROM public.bitacora b WHERE b.junta_id=$1 AND (b.fecha AT TIME ZONE ${ZONA})::date BETWEEN $2::date AND $3::date`;
    const f = (await this.connection.query<{ total: number; personas: number; sesion: number; creacion: number; edicion: number; anulacion: number; ultimo: string | null }>(`
      SELECT count(*)::int AS total, count(DISTINCT b.usuario_id)::int AS personas,
        count(*) FILTER (WHERE (${categoriaSql})='sesion')::int AS sesion,
        count(*) FILTER (WHERE (${categoriaSql})='creacion')::int AS creacion,
        count(*) FILTER (WHERE (${categoriaSql})='edicion')::int AS edicion,
        count(*) FILTER (WHERE (${categoriaSql})='anulacion')::int AS anulacion,
        to_char(max(b.fecha) AT TIME ZONE ${ZONA}, 'YYYY-MM-DD HH24:MI') AS ultimo ${desde}`, v)).rows[0]!;
    const porModulo = (await this.connection.query<{ modulo: string; eventos: number }>(`
      SELECT ${moduleSql} AS modulo, count(*)::int AS eventos ${desde} GROUP BY 1 ORDER BY 2 DESC, 1`, v)).rows;
    return {
      ...rango, totalEventos: f.total, personas: f.personas, porModulo,
      porCategoria: { sesion: f.sesion, creacion: f.creacion, edicion: f.edicion, anulacion: f.anulacion },
      ultimoEvento: f.ultimo, fechaCorte: hoy,
    };
  }
}
