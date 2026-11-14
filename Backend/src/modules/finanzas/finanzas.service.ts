import { AppError } from '../../errors/app-error.js';
import type {
  CreateCategoriaInput,
  UpdateCategoriaInput,
  QueryCategoriasInput,
  CreateCuentaInput,
  UpdateCuentaInput,
  QueryCuentasInput,
  CreateMovimientoManualInput,
  AnularMovimientoInput,
  FiltroMovimientosInput,
  CreateSaldoBancarioInput,
  FiltroSaldosInput,
  FiltroTrimestralInput,
} from './finanzas.schema.js';

export type CategoriaRecord = {
  categoriaId: number;
  nombre: string;
  tipo: 'ingreso' | 'egreso';
  descripcion: string | null;
  activo: boolean;
};

export type CuentaRecord = {
  cuentaId: number;
  juntaId: number;
  alias: string;
  tipo: 'ahorro' | 'corriente' | 'caja';
  banco: string | null;
  numeroCuenta: string | null;
  saldoInicial: string;
  activo: boolean;
  creadoEn: string;
};

export type MapeoCargoRecord = {
  tipoCargo: string;
  categoriaId: number;
  categoriaNombre?: string;
  categoriaTipo?: string;
};

export type MovimientoRecord = {
  movimientoId: number;
  cuentaId: number;
  cuentaAlias?: string;
  categoriaId: number;
  categoriaNombre?: string;
  tipoMovimiento: 'ingreso' | 'egreso';
  pagoId: number | null;
  monto: string;
  fecha: string;
  descripcion: string;
  comprobanteRef: string | null;
  estado: 'registrado' | 'anulado';
  usuarioId: number;
  fechaRegistro: string;
  anuladoPor: number | null;
  anuladoEn: string | null;
  motivoAnulacion: string | null;
};

export type SaldoBancarioRecord = {
  saldoId: number;
  cuentaId: number;
  cuentaAlias?: string;
  fechaCorte: string;
  saldo: string;
  usuarioId: number;
  registradoEn: string;
};

export type ResumenTrimestralRecord = {
  juntaId: number;
  anio: number;
  trimestre: number;
  inicio: string;
  fin: string;
  saldoInicial: string;
  ingresosMensualidades: string;
  otrosIngresos: string;
  gastos: string;
  saldoCalculado: string;
  saldoRegistrado: string | null;
  diferencia: string | null;
};

export interface FinanzasRepository {
  // Categorias
  listarCategorias(tipo?: string, activo?: boolean): Promise<CategoriaRecord[]>;
  findCategoriaById(id: number): Promise<CategoriaRecord | null>;
  crearCategoria(d: CreateCategoriaInput): Promise<CategoriaRecord>;
  actualizarCategoria(id: number, d: UpdateCategoriaInput): Promise<CategoriaRecord>;
  cambiarEstadoCategoria(id: number, activo: boolean): Promise<void>;

  // Cuentas
  listarCuentas(juntaId: number, tipo?: string, activo?: boolean): Promise<CuentaRecord[]>;
  findCuentaById(juntaId: number, cuentaId: number): Promise<CuentaRecord | null>;
  crearCuenta(juntaId: number, d: CreateCuentaInput): Promise<CuentaRecord>;
  actualizarCuenta(juntaId: number, cuentaId: number, d: UpdateCuentaInput): Promise<CuentaRecord>;
  cambiarEstadoCuenta(juntaId: number, cuentaId: number, activo: boolean): Promise<void>;

  // Mapeos de cobro
  listarMapeosCargos(): Promise<MapeoCargoRecord[]>;
  findMapeoCargo(tipoCargo: string): Promise<MapeoCargoRecord | null>;
  actualizarMapeoCargo(tipoCargo: string, categoriaId: number): Promise<MapeoCargoRecord>;

  // Movimientos
  listarMovimientos(juntaId: number, filtros: FiltroMovimientosInput): Promise<MovimientoRecord[]>;
  findMovimientoById(juntaId: number, movimientoId: number): Promise<MovimientoRecord | null>;
  crearMovimientoManual(juntaId: number, usuarioId: number, d: CreateMovimientoManualInput, tipoEsperado: 'ingreso' | 'egreso'): Promise<MovimientoRecord>;
  anularMovimiento(juntaId: number, movimientoId: number, usuarioId: number, motivo: string): Promise<MovimientoRecord>;

  // Saldos Bancarios
  listarSaldos(juntaId: number, filtros: FiltroSaldosInput): Promise<SaldoBancarioRecord[]>;
  findSaldoById(juntaId: number, saldoId: number): Promise<SaldoBancarioRecord | null>;
  registrarSaldo(juntaId: number, usuarioId: number, d: CreateSaldoBancarioInput): Promise<SaldoBancarioRecord>;

  // Resumen / Reportes
  obtenerResumenTrimestral(juntaId: number, filtros: FiltroTrimestralInput): Promise<ResumenTrimestralRecord[]>;
}

export class FinanzasService {
  constructor(private readonly repo: FinanzasRepository) {}

  // ==========================================
  // Categorías Financieras
  // ==========================================
  async listarCategorias(query?: QueryCategoriasInput): Promise<CategoriaRecord[]> {
    return this.repo.listarCategorias(query?.tipo, query?.activo);
  }

  async consultarCategoria(id: number): Promise<CategoriaRecord> {
    const cat = await this.repo.findCategoriaById(id);
    if (!cat) throw new AppError('NOT_FOUND', 'La categoria financiera no existe');
    return cat;
  }

  async crearCategoria(d: CreateCategoriaInput): Promise<CategoriaRecord> {
    return this.repo.crearCategoria(d);
  }

  async actualizarCategoria(id: number, d: UpdateCategoriaInput): Promise<CategoriaRecord> {
    await this.consultarCategoria(id);
    return this.repo.actualizarCategoria(id, d);
  }

  async cambiarEstadoCategoria(id: number, activo: boolean): Promise<void> {
    await this.consultarCategoria(id);
    await this.repo.cambiarEstadoCategoria(id, activo);
  }

  // ==========================================
  // Cuentas Bancarias y Cajas
  // ==========================================
  async listarCuentas(juntaId: number, query?: QueryCuentasInput): Promise<CuentaRecord[]> {
    return this.repo.listarCuentas(juntaId, query?.tipo, query?.activo);
  }

  async consultarCuenta(juntaId: number, cuentaId: number): Promise<CuentaRecord> {
    const cuenta = await this.repo.findCuentaById(juntaId, cuentaId);
    if (!cuenta) throw new AppError('NOT_FOUND', 'La cuenta bancaria o caja no existe en esta junta');
    return cuenta;
  }

  async crearCuenta(juntaId: number, d: CreateCuentaInput): Promise<CuentaRecord> {
    if (d.tipo !== 'caja' && (!d.banco || !d.numeroCuenta)) {
      throw new AppError('BAD_REQUEST', 'Las cuentas bancarias requieren banco y numero de cuenta');
    }
    return this.repo.crearCuenta(juntaId, d);
  }

  async actualizarCuenta(juntaId: number, cuentaId: number, d: UpdateCuentaInput): Promise<CuentaRecord> {
    const actual = await this.consultarCuenta(juntaId, cuentaId);
    const nuevoTipo = d.tipo ?? actual.tipo;
    const nuevoBanco = d.banco !== undefined ? d.banco : actual.banco;
    const nuevoNumero = d.numeroCuenta !== undefined ? d.numeroCuenta : actual.numeroCuenta;

    if (nuevoTipo !== 'caja' && (!nuevoBanco || !nuevoNumero)) {
      throw new AppError('BAD_REQUEST', 'Las cuentas bancarias requieren banco y numero de cuenta');
    }
    return this.repo.actualizarCuenta(juntaId, cuentaId, d);
  }

  async cambiarEstadoCuenta(juntaId: number, cuentaId: number, activo: boolean): Promise<void> {
    await this.consultarCuenta(juntaId, cuentaId);
    await this.repo.cambiarEstadoCuenta(juntaId, cuentaId, activo);
  }

  // ==========================================
  // Mapeo de Cargos
  // ==========================================
  async listarMapeosCargos(): Promise<MapeoCargoRecord[]> {
    return this.repo.listarMapeosCargos();
  }

  async consultarMapeoCargo(tipoCargo: string): Promise<MapeoCargoRecord> {
    const mapeo = await this.repo.findMapeoCargo(tipoCargo);
    if (!mapeo) throw new AppError('NOT_FOUND', `No existe configuracion de mapeo para el tipo de cargo '${tipoCargo}'`);
    return mapeo;
  }

  async actualizarMapeoCargo(tipoCargo: string, categoriaId: number): Promise<MapeoCargoRecord> {
    await this.consultarMapeoCargo(tipoCargo);
    const cat = await this.repo.findCategoriaById(categoriaId);
    if (!cat) throw new AppError('NOT_FOUND', 'La categoria financiera de destino no existe');
    if (cat.tipo !== 'ingreso') {
      throw new AppError('BAD_REQUEST', 'Los cargos del sistema solo pueden asociarse a categorias de tipo ingreso');
    }
    if (!cat.activo) {
      throw new AppError('CONFLICT', 'No se puede asociar una categoria inactiva al mapeo de cargos');
    }
    return this.repo.actualizarMapeoCargo(tipoCargo, categoriaId);
  }

  // ==========================================
  // Movimientos (Ingresos y Egresos Manuales)
  // ==========================================
  async listarMovimientos(juntaId: number, filtros: FiltroMovimientosInput): Promise<MovimientoRecord[]> {
    return this.repo.listarMovimientos(juntaId, filtros);
  }

  async consultarMovimiento(juntaId: number, movimientoId: number): Promise<MovimientoRecord> {
    const mov = await this.repo.findMovimientoById(juntaId, movimientoId);
    if (!mov) throw new AppError('NOT_FOUND', 'El movimiento no existe en esta junta');
    return mov;
  }

  async registrarGastoManual(juntaId: number, usuarioId: number, d: CreateMovimientoManualInput): Promise<MovimientoRecord> {
    const cuenta = await this.consultarCuenta(juntaId, d.cuentaId);
    if (!cuenta.activo) {
      throw new AppError('CONFLICT', 'No se pueden registrar gastos en una cuenta inactiva');
    }

    const cat = await this.consultarCategoria(d.categoriaId);
    if (cat.tipo !== 'egreso') {
      throw new AppError('BAD_REQUEST', 'El registro de un gasto manual requiere una categoria de tipo egreso');
    }
    if (!cat.activo) {
      throw new AppError('CONFLICT', 'La categoria de gasto seleccionada esta inactiva');
    }

    return this.repo.crearMovimientoManual(juntaId, usuarioId, d, 'egreso');
  }

  async registrarIngresoManual(juntaId: number, usuarioId: number, d: CreateMovimientoManualInput): Promise<MovimientoRecord> {
    const cuenta = await this.consultarCuenta(juntaId, d.cuentaId);
    if (!cuenta.activo) {
      throw new AppError('CONFLICT', 'No se pueden registrar ingresos en una cuenta inactiva');
    }

    const cat = await this.consultarCategoria(d.categoriaId);
    if (cat.tipo !== 'ingreso') {
      throw new AppError('BAD_REQUEST', 'El registro de un ingreso manual requiere una categoria de tipo ingreso');
    }
    if (!cat.activo) {
      throw new AppError('CONFLICT', 'La categoria de ingreso seleccionada esta inactiva');
    }

    return this.repo.crearMovimientoManual(juntaId, usuarioId, d, 'ingreso');
  }

  async anularMovimiento(juntaId: number, movimientoId: number, usuarioId: number, d: AnularMovimientoInput): Promise<MovimientoRecord> {
    const mov = await this.consultarMovimiento(juntaId, movimientoId);
    if (mov.estado === 'anulado') {
      throw new AppError('CONFLICT', 'El movimiento ya se encuentra anulado');
    }
    if (mov.pagoId !== null) {
      throw new AppError(
        'BAD_REQUEST',
        'Los ingresos generados automaticamente por cobro de recibos no pueden anularse directamente aqui; deben gestionarse mediante la anulacion del pago respectivo'
      );
    }
    return this.repo.anularMovimiento(juntaId, movimientoId, usuarioId, d.motivo);
  }

  // ==========================================
  // Saldos Bancarios (Arqueos / Conciliación)
  // ==========================================
  async listarSaldos(juntaId: number, filtros: FiltroSaldosInput): Promise<SaldoBancarioRecord[]> {
    if (filtros.cuentaId !== undefined) {
      await this.consultarCuenta(juntaId, filtros.cuentaId);
    }
    return this.repo.listarSaldos(juntaId, filtros);
  }

  async consultarSaldo(juntaId: number, saldoId: number): Promise<SaldoBancarioRecord> {
    const saldo = await this.repo.findSaldoById(juntaId, saldoId);
    if (!saldo) throw new AppError('NOT_FOUND', 'El registro de saldo no existe en esta junta');
    return saldo;
  }

  async registrarSaldo(juntaId: number, usuarioId: number, d: CreateSaldoBancarioInput): Promise<SaldoBancarioRecord> {
    const cuenta = await this.consultarCuenta(juntaId, d.cuentaId);
    if (!cuenta.activo) {
      throw new AppError('CONFLICT', 'No se puede registrar saldo para una cuenta inactiva');
    }
    return this.repo.registrarSaldo(juntaId, usuarioId, d);
  }

  // ==========================================
  // Resumen Trimestral y Reportes
  // ==========================================
  async obtenerResumenTrimestral(juntaId: number, filtros: FiltroTrimestralInput): Promise<ResumenTrimestralRecord[]> {
    return this.repo.obtenerResumenTrimestral(juntaId, filtros);
  }
}

