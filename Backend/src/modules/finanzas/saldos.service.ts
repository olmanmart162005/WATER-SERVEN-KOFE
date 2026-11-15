import { AppError } from '../../errors/app-error.js';
import type { ConciliacionItem, SaldoBody, SaldoItem, SaldosFiltro } from './finanzas.schema.js';

export type CuentaBloqueada = { cuentaId: number; estado: 'activo' | 'inactivo' };

export interface SaldosRepository {
  /** fn_hoy() como AAAA-MM-DD (fecha civil de la junta). */
  hoy(): Promise<string>;
  /** Bloquea la cuenta (FOR UPDATE) solo si pertenece a la junta. */
  bloquearCuenta(juntaId: number, cuentaId: number): Promise<CuentaBloqueada | null>;
  /** Sin bloqueo, para validar filtros de lectura. */
  existeCuenta(juntaId: number, cuentaId: number): Promise<boolean>;
  crear(body: SaldoBody, usuarioId: number): Promise<SaldoItem>;
  listar(juntaId: number, f: SaldosFiltro): Promise<SaldoItem[]>;
  conciliar(juntaId: number, fechaCorte: string | null): Promise<ConciliacionItem[]>;
}

const noExiste = () => new AppError('NOT_FOUND', 'La cuenta no existe en esta junta');

/** Traduce la violación del índice único cuenta+fecha; cualquier otro error se relanza tal cual. */
export function traducirErrorSaldo(error: unknown): never {
  const e = error as { code?: string; constraint?: string };
  if (e?.code === '23505' && e.constraint === 'saldos_bancarios_cuenta_id_fecha_corte_key') {
    throw new AppError('CONFLICT', 'Ya existe un saldo de corte para esa cuenta y fecha');
  }
  throw error;
}

export class SaldosService {
  constructor(private readonly repo: SaldosRepository) {}

  private async noFutura(fecha: string): Promise<void> {
    // Fechas civiles AAAA-MM-DD: la comparación de texto equivale a la cronológica.
    if (fecha > await this.repo.hoy()) throw new AppError('BAD_REQUEST', 'La fecha de corte no puede ser futura');
  }

  async registrar(juntaId: number, body: SaldoBody, usuarioId: number): Promise<SaldoItem> {
    await this.noFutura(body.fechaCorte);
    const cuenta = await this.repo.bloquearCuenta(juntaId, body.cuentaId);
    if (!cuenta) throw noExiste();
    if (cuenta.estado !== 'activo') throw new AppError('CONFLICT', 'La cuenta está inactiva');
    try {
      return await this.repo.crear(body, usuarioId);
    } catch (error) {
      return traducirErrorSaldo(error);
    }
  }

  async listar(juntaId: number, f: SaldosFiltro): Promise<SaldoItem[]> {
    if (f.cuentaId !== undefined && !await this.repo.existeCuenta(juntaId, f.cuentaId)) throw noExiste();
    return this.repo.listar(juntaId, f);
  }

  /** Sin fecha, el repositorio usa el último día del mes anterior a fn_hoy(). */
  async conciliar(juntaId: number, fechaCorte?: string): Promise<ConciliacionItem[]> {
    if (fechaCorte !== undefined) await this.noFutura(fechaCorte);
    return this.repo.conciliar(juntaId, fechaCorte ?? null);
  }
}
