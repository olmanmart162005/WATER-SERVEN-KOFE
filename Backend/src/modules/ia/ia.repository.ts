import { AppError } from '../../errors/app-error.js';
import type { SqlConnection } from '../../security/repository.js';
import type { ArgumentosRecaudacion, PeriodoPredefinido } from './ia.catalogo.js';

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
}
