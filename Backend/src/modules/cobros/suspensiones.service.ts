import { AppError } from '../../errors/app-error.js';
import type { ReconexionResultado, SuspenderBody, SuspensionItem } from './cobros.schema.js';

export type EstadoConexion = 'solicitada' | 'activa' | 'suspendida' | 'cancelada';
/** cargoReconexionId: cargo de reconexión ya enlazado a la suspensión abierta, si existe. */
export type ConexionBloqueada = { conexionId: number; estado: EstadoConexion; mesesAdeudados: number; umbral: number; cargoReconexionId: number | null };
export type HistorialFiltro = { conexionId?: number; abiertas?: boolean; limit: number; offset: number };

export interface SuspensionesRepository {
  /** Bloquea la conexión (FOR UPDATE) solo si pertenece a la junta. */
  bloquearConexion(juntaId: number, conexionId: number): Promise<ConexionBloqueada | null>;
  suspender(conexionId: number, usuarioId: number, motivo: string | null, forzar: boolean): Promise<number>;
  reconectar(conexionId: number, usuarioId: number): Promise<ReconexionResultado>;
  historial(juntaId: number, f: HistorialFiltro): Promise<{ items: SuspensionItem[]; total: number }>;
}

/** Traduce errores de los procedimientos del DBA a mensajes propios; nunca devuelve el texto de PostgreSQL. */
export function traducirErrorSql(error: unknown): never {
  const e = error as { code?: string; constraint?: string };
  if (e?.code === '23505' && e.constraint === 'ux_suspension_abierta') throw new AppError('CONFLICT', 'La conexión ya tiene una suspensión abierta');
  if (e?.code === 'P0001') throw new AppError('CONFLICT', 'No se pudo completar la operación sobre la conexión');
  throw error;
}

export class SuspensionesService {
  constructor(private readonly repo: SuspensionesRepository) {}

  private async conexion(juntaId: number, conexionId: number): Promise<ConexionBloqueada> {
    const conexion = await this.repo.bloquearConexion(juntaId, conexionId);
    if (!conexion) throw new AppError('NOT_FOUND', 'La conexión no existe en esta junta');
    return conexion;
  }

  async suspender(juntaId: number, conexionId: number, usuarioId: number, body: SuspenderBody): Promise<{ suspensionId: number }> {
    const conexion = await this.conexion(juntaId, conexionId);
    if (conexion.estado !== 'activa') throw new AppError('CONFLICT', 'Solo se suspende una conexión activa');
    const forzar = body.forzar ?? false;
    if (!forzar && conexion.mesesAdeudados < conexion.umbral) {
      throw new AppError('CONFLICT', `Debe ${conexion.mesesAdeudados} mes(es); la junta suspende desde ${conexion.umbral}`);
    }
    try {
      return { suspensionId: await this.repo.suspender(conexionId, usuarioId, body.motivo ?? null, forzar) };
    } catch (error) {
      traducirErrorSql(error);
    }
  }

  /**
   * El SP solo registra bitácora cuando reconecta; si crea el cargo de reconexión sin reconectar,
   * `registrarCargo` lo audita en la misma transacción (RULES §6.6).
   */
  async reconectar(juntaId: number, conexionId: number, usuarioId: number,
    registrarCargo: (cargoId: number) => Promise<void> = async () => {}): Promise<ReconexionResultado> {
    const conexion = await this.conexion(juntaId, conexionId);
    if (conexion.estado !== 'suspendida') throw new AppError('CONFLICT', 'La conexión no está suspendida');
    let resultado: ReconexionResultado;
    try {
      resultado = await this.repo.reconectar(conexionId, usuarioId);
    } catch (error) {
      traducirErrorSql(error);
    }
    if (resultado.cargoReconexionId !== null && resultado.cargoReconexionId !== conexion.cargoReconexionId) {
      await registrarCargo(resultado.cargoReconexionId);
    }
    return resultado;
  }

  historial(juntaId: number, f: HistorialFiltro) {
    return this.repo.historial(juntaId, f);
  }
}
