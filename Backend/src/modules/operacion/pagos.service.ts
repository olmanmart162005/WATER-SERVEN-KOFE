import type { PagosPendientesQuery } from './pagos.schema.js';
import { AppError } from '../../errors/app-error.js';
import { dbCall } from './operacion.sql.js';
import type { PostgresPagosRepository } from './pagos.repository.js';
import type { PagoQuery, RegistrarPago } from './pagos.schema.js';

export class PagosService {
  constructor(private readonly repository: PostgresPagosRepository) {}
  pendientes(juntaId: number, q: PagosPendientesQuery) { return this.repository.pendientes(juntaId,q); }
  list(juntaId: number, q: PagoQuery) { return this.repository.list(juntaId, q); }
  async get(juntaId: number, pagoId: number) {
    const pago = await this.repository.find(juntaId, pagoId);
    if (!pago) throw new AppError('NOT_FOUND', 'El pago no existe en esta junta');
    return { ...pago, detalle: await this.repository.lineas(pagoId) };
  }
  async registrar(juntaId: number, conexionId: number, usuarioId: number, data: RegistrarPago) {
    if (!await this.repository.conexionExiste(juntaId, conexionId)) throw new AppError('NOT_FOUND', 'La conexión no existe en esta junta');
    const id = await dbCall(() => this.repository.registrar(conexionId, usuarioId, data));
    return this.get(juntaId, id);
  }
  async anular(juntaId: number, pagoId: number, usuarioId: number, motivo: string) {
    if (!await this.repository.find(juntaId, pagoId, true)) throw new AppError('NOT_FOUND', 'El pago no existe en esta junta');
    await dbCall(() => this.repository.anular(pagoId, usuarioId, motivo));
    return this.get(juntaId, pagoId);
  }
  async verificar(juntaId: number, pagoId: number, usuarioId: number, aprobado: boolean) {
    if (!await this.repository.find(juntaId, pagoId, true)) throw new AppError('NOT_FOUND', 'El pago no existe en esta junta');
    await dbCall(() => this.repository.verificar(pagoId, usuarioId, aprobado));
    return this.get(juntaId, pagoId);
  }
}
