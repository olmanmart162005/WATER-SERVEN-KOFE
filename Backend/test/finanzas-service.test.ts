import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FinanzasService, type FinanzasRepository, type CategoriaRecord, type CuentaRecord, type MovimientoRecord, type MapeoCargoRecord, type SaldoBancarioRecord } from '../src/modules/finanzas/finanzas.service.js';
import { AppError } from '../src/errors/app-error.js';

describe('FinanzasService (Unit Tests)', () => {
  let mockRepo: FinanzasRepository;
  let service: FinanzasService;

  const mockCategoriaIngreso: CategoriaRecord = {
    categoriaId: 1,
    nombre: 'Cobro Agua',
    tipo: 'ingreso',
    descripcion: 'Cobro mensual regular',
    activo: true,
  };

  const mockCategoriaEgreso: CategoriaRecord = {
    categoriaId: 2,
    nombre: 'Quimicos y Cloro',
    tipo: 'egreso',
    descripcion: 'Tratamiento del agua',
    activo: true,
  };

  const mockCuentaActiva: CuentaRecord = {
    cuentaId: 10,
    juntaId: 1,
    alias: 'Caja Chica',
    tipo: 'caja',
    banco: null,
    numeroCuenta: null,
    saldoInicial: '1000.00',
    activo: true,
    creadoEn: '2026-11-12T00:00:00Z',
  };

  const mockCuentaInactiva: CuentaRecord = {
    ...mockCuentaActiva,
    cuentaId: 11,
    alias: 'Cuenta Antigua',
    activo: false,
  };

  const mockMovimientoManual: MovimientoRecord = {
    movimientoId: 100,
    cuentaId: 10,
    categoriaId: 2,
    tipoMovimiento: 'egreso',
    pagoId: null,
    monto: '150.00',
    fecha: '2026-11-12',
    descripcion: 'Compra de tuberias',
    comprobanteRef: 'FACT-001',
    estado: 'registrado',
    usuarioId: 5,
    fechaRegistro: '2026-11-12T10:00:00Z',
    anuladoPor: null,
    anuladoEn: null,
    motivoAnulacion: null,
  };

  beforeEach(() => {
    mockRepo = {
      listarCategorias: vi.fn().mockResolvedValue([mockCategoriaIngreso, mockCategoriaEgreso]),
      findCategoriaById: vi.fn().mockImplementation(async (id: number) => {
        if (id === 1) return mockCategoriaIngreso;
        if (id === 2) return mockCategoriaEgreso;
        return null;
      }),
      crearCategoria: vi.fn().mockResolvedValue(mockCategoriaIngreso),
      actualizarCategoria: vi.fn().mockResolvedValue(mockCategoriaIngreso),
      cambiarEstadoCategoria: vi.fn().mockResolvedValue(undefined),

      listarCuentas: vi.fn().mockResolvedValue([mockCuentaActiva]),
      findCuentaById: vi.fn().mockImplementation(async (_juntaId: number, cuentaId: number) => {
        if (cuentaId === 10) return mockCuentaActiva;
        if (cuentaId === 11) return mockCuentaInactiva;
        return null;
      }),
      crearCuenta: vi.fn().mockResolvedValue(mockCuentaActiva),
      actualizarCuenta: vi.fn().mockResolvedValue(mockCuentaActiva),
      cambiarEstadoCuenta: vi.fn().mockResolvedValue(undefined),

      listarMapeosCargos: vi.fn().mockResolvedValue([]),
      findMapeoCargo: vi.fn().mockImplementation(async (tipo: string) => {
        if (tipo === 'mensualidad') return { tipoCargo: 'mensualidad', categoriaId: 1 };
        return null;
      }),
      actualizarMapeoCargo: vi.fn().mockResolvedValue({ tipoCargo: 'mensualidad', categoriaId: 1 }),

      listarMovimientos: vi.fn().mockResolvedValue([mockMovimientoManual]),
      findMovimientoById: vi.fn().mockImplementation(async (_juntaId: number, id: number) => {
        if (id === 100) return mockMovimientoManual;
        if (id === 200) return { ...mockMovimientoManual, movimientoId: 200, pagoId: 50 }; // Proveniente de pago
        if (id === 300) return { ...mockMovimientoManual, movimientoId: 300, estado: 'anulado' }; // Ya anulado
        return null;
      }),
      crearMovimientoManual: vi.fn().mockResolvedValue(mockMovimientoManual),
      anularMovimiento: vi.fn().mockResolvedValue({ ...mockMovimientoManual, estado: 'anulado' }),

      listarSaldos: vi.fn().mockResolvedValue([]),
      findSaldoById: vi.fn().mockResolvedValue(null),
      registrarSaldo: vi.fn().mockResolvedValue({
        saldoId: 1,
        cuentaId: 10,
        fechaCorte: '2026-11-12',
        saldo: '1500.00',
        usuarioId: 5,
        registradoEn: '2026-11-12T10:00:00Z',
      }),

      obtenerResumenTrimestral: vi.fn().mockResolvedValue([]),
    };

    service = new FinanzasService(mockRepo);
  });

  // ==========================================
  // Categorías
  // ==========================================
  describe('Categorías Financieras', () => {
    it('listarCategorias delega al repositorio', async () => {
      const result = await service.listarCategorias({ tipo: 'ingreso' });
      expect(mockRepo.listarCategorias).toHaveBeenCalledWith('ingreso', undefined);
      expect(result).toHaveLength(2);
    });

    it('consultarCategoria lanza NOT_FOUND si no existe', async () => {
      await expect(service.consultarCategoria(999)).rejects.toThrow(AppError);
    });

    it('actualizarCategoria lanza NOT_FOUND si la categoría no existe', async () => {
      await expect(service.actualizarCategoria(999, { nombre: 'Cambio' })).rejects.toThrow(AppError);
    });
  });

  // ==========================================
  // Cuentas Bancarias
  // ==========================================
  describe('Cuentas Bancarias', () => {
    it('crearCuenta rechaza cuentas bancarias sin banco o numeroCuenta', async () => {
      await expect(
        service.crearCuenta(1, {
          alias: 'BAC Ahorro',
          tipo: 'ahorro',
          banco: null,
          numeroCuenta: null,
          saldoInicial: '0.00',
        })
      ).rejects.toThrow(AppError);
    });

    it('crearCuenta permite tipo caja sin banco ni numeroCuenta', async () => {
      const res = await service.crearCuenta(1, {
        alias: 'Caja Operativa',
        tipo: 'caja',
        saldoInicial: '100.00',
      });
      expect(res).toBeDefined();
    });

    it('consultarCuenta lanza NOT_FOUND si no existe en la junta', async () => {
      await expect(service.consultarCuenta(1, 999)).rejects.toThrow(AppError);
    });
  });

  // ==========================================
  // Mapeo de Cargos
  // ==========================================
  describe('Mapeo de Cargos', () => {
    it('actualizarMapeoCargo rechaza asociar a una categoría de tipo egreso', async () => {
      await expect(service.actualizarMapeoCargo('mensualidad', 2)).rejects.toThrow(AppError);
    });

    it('actualizarMapeoCargo permite asociar a una categoría de tipo ingreso activa', async () => {
      const res = await service.actualizarMapeoCargo('mensualidad', 1);
      expect(res).toBeDefined();
      expect(mockRepo.actualizarMapeoCargo).toHaveBeenCalledWith('mensualidad', 1);
    });
  });

  // ==========================================
  // Movimientos
  // ==========================================
  describe('Movimientos Manuales', () => {
    it('registrarGastoManual rechaza cuenta inactiva', async () => {
      await expect(
        service.registrarGastoManual(1, 5, {
          cuentaId: 11,
          categoriaId: 2,
          monto: '50.00',
          descripcion: 'Gasto en cuenta inactiva',
        })
      ).rejects.toThrow(AppError);
    });

    it('registrarGastoManual rechaza categoría de tipo ingreso', async () => {
      await expect(
        service.registrarGastoManual(1, 5, {
          cuentaId: 10,
          categoriaId: 1, // Es ingreso
          monto: '50.00',
          descripcion: 'Gasto con categoría errónea',
        })
      ).rejects.toThrow(AppError);
    });

    it('registrarGastoManual registra exitosamente cuando datos son válidos', async () => {
      const mov = await service.registrarGastoManual(1, 5, {
        cuentaId: 10,
        categoriaId: 2, // Es egreso
        monto: '150.00',
        descripcion: 'Compra de tubos PVC',
      });
      expect(mov).toBeDefined();
      expect(mockRepo.crearMovimientoManual).toHaveBeenCalledWith(
        1,
        5,
        expect.objectContaining({ cuentaId: 10, categoriaId: 2 }),
        'egreso'
      );
    });

    it('registrarIngresoManual rechaza categoría de tipo egreso', async () => {
      await expect(
        service.registrarIngresoManual(1, 5, {
          cuentaId: 10,
          categoriaId: 2, // Es egreso
          monto: '500.00',
          descripcion: 'Ingreso erróneo',
        })
      ).rejects.toThrow(AppError);
    });

    it('anularMovimiento rechaza anular movimiento ya anulado', async () => {
      await expect(service.anularMovimiento(1, 300, 5, { motivo: 'Reanular' })).rejects.toThrow(AppError);
    });

    it('anularMovimiento rechaza anular movimientos originados por cobro de pagos', async () => {
      await expect(
        service.anularMovimiento(1, 200, 5, { motivo: 'Intentar anular ingreso automático' })
      ).rejects.toThrow(AppError);
    });

    it('anularMovimiento permite anular gasto manual registrado', async () => {
      const res = await service.anularMovimiento(1, 100, 5, { motivo: 'Factura duplicada' });
      expect(res.estado).toBe('anulado');
      expect(mockRepo.anularMovimiento).toHaveBeenCalledWith(1, 100, 5, 'Factura duplicada');
    });
  });

  // ==========================================
  // Saldos Bancarios
  // ==========================================
  describe('Saldos Bancarios', () => {
    it('registrarSaldo rechaza cuenta inactiva', async () => {
      await expect(
        service.registrarSaldo(1, 5, {
          cuentaId: 11,
          fechaCorte: '2026-11-12',
          saldo: '500.00',
        })
      ).rejects.toThrow(AppError);
    });

    it('registrarSaldo permite registrar saldo para cuenta activa', async () => {
      const res = await service.registrarSaldo(1, 5, {
        cuentaId: 10,
        fechaCorte: '2026-11-12',
        saldo: '1500.00',
      });
      expect(res).toBeDefined();
      expect(res.saldo).toBe('1500.00');
    });
  });
});

