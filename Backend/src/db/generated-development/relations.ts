// Generado desde pg_constraint conservando el orden de cada FK compuesta.
import { relations } from 'drizzle-orm/relations';
import { calles, juntas, sectores, roles, usuarios, usuariosRoles, tiposTarifa, tarifas, abonados, asambleas, conexiones, interrupciones, suspensiones, talonarios, cargos, asistencias, movimientos, reclamos, pagos, pagoDetalle, cuentasBancarias, categoriasFinancieras, saldosBancarios, mantenimientos, authRefreshTokens, authSesiones, authRecuperaciones, bitacora } from './schema.js';

export const callesRelations = relations(calles, ({ one, many }) => ({
  "calles_sector_id_fkey": one(sectores, { fields: [calles.sectorId], references: [sectores.sectorId], relationName: "calles_sector_id_fkey" }),
  "fk_conexiones_calles_reverse": many(conexiones, { relationName: "fk_conexiones_calles" }),
  "interrupciones_calle_id_fkey_reverse": many(interrupciones, { relationName: "interrupciones_calle_id_fkey" }),
}));

export const juntasRelations = relations(juntas, ({ one, many }) => ({
  "abonados_junta_id_fkey_reverse": many(abonados, { relationName: "abonados_junta_id_fkey" }),
  "asambleas_junta_id_fkey_reverse": many(asambleas, { relationName: "asambleas_junta_id_fkey" }),
  "asistencias_junta_id_fkey_reverse": many(asistencias, { relationName: "asistencias_junta_id_fkey" }),
  "bitacora_junta_id_fkey_reverse": many(bitacora, { relationName: "bitacora_junta_id_fkey" }),
  "cargos_junta_id_fkey_reverse": many(cargos, { relationName: "cargos_junta_id_fkey" }),
  "conexiones_junta_id_fkey_reverse": many(conexiones, { relationName: "conexiones_junta_id_fkey" }),
  "cuentas_bancarias_junta_id_fkey_reverse": many(cuentasBancarias, { relationName: "cuentas_bancarias_junta_id_fkey" }),
  "mantenimientos_junta_id_fkey_reverse": many(mantenimientos, { relationName: "mantenimientos_junta_id_fkey" }),
  "roles_junta_id_fkey_reverse": many(roles, { relationName: "roles_junta_id_fkey" }),
  "sectores_junta_id_fkey_reverse": many(sectores, { relationName: "sectores_junta_id_fkey" }),
  "tipos_tarifa_junta_id_fkey_reverse": many(tiposTarifa, { relationName: "tipos_tarifa_junta_id_fkey" }),
  "usuarios_junta_id_fkey_reverse": many(usuarios, { relationName: "usuarios_junta_id_fkey" }),
}));

export const sectoresRelations = relations(sectores, ({ one, many }) => ({
  "sectores_junta_id_fkey": one(juntas, { fields: [sectores.juntaId], references: [juntas.juntaId], relationName: "sectores_junta_id_fkey" }),
  "calles_sector_id_fkey_reverse": many(calles, { relationName: "calles_sector_id_fkey" }),
  "fk_conexiones_sectores_reverse": many(conexiones, { relationName: "fk_conexiones_sectores" }),
  "fk_mantenimiento_sector_reverse": many(mantenimientos, { relationName: "fk_mantenimiento_sector" }),
}));

export const rolesRelations = relations(roles, ({ one, many }) => ({
  "roles_junta_id_fkey": one(juntas, { fields: [roles.juntaId], references: [juntas.juntaId], relationName: "roles_junta_id_fkey" }),
  "fk_usuarios_roles_rol_junta_reverse": many(usuariosRoles, { relationName: "fk_usuarios_roles_rol_junta" }),
}));

export const usuariosRelations = relations(usuarios, ({ one, many }) => ({
  "usuarios_junta_id_fkey": one(juntas, { fields: [usuarios.juntaId], references: [juntas.juntaId], relationName: "usuarios_junta_id_fkey" }),
  "asambleas_usuario_id_fkey_reverse": many(asambleas, { relationName: "asambleas_usuario_id_fkey" }),
  "asistencias_usuario_id_fkey_reverse": many(asistencias, { relationName: "asistencias_usuario_id_fkey" }),
  "auth_recuperaciones_usuario_id_fkey_reverse": many(authRecuperaciones, { relationName: "auth_recuperaciones_usuario_id_fkey" }),
  "auth_sesiones_usuario_id_fkey_reverse": many(authSesiones, { relationName: "auth_sesiones_usuario_id_fkey" }),
  "bitacora_usuario_id_fkey_reverse": many(bitacora, { relationName: "bitacora_usuario_id_fkey" }),
  "cargos_usuario_id_fkey_reverse": many(cargos, { relationName: "cargos_usuario_id_fkey" }),
  "interrupciones_usuario_id_fkey_reverse": many(interrupciones, { relationName: "interrupciones_usuario_id_fkey" }),
  "mantenimientos_usuario_id_fkey_reverse": many(mantenimientos, { relationName: "mantenimientos_usuario_id_fkey" }),
  "movimientos_usuario_id_fkey_reverse": many(movimientos, { relationName: "movimientos_usuario_id_fkey" }),
  "pagos_usuario_id_fkey_reverse": many(pagos, { relationName: "pagos_usuario_id_fkey" }),
  "reclamos_respondido_por_fkey_reverse": many(reclamos, { relationName: "reclamos_respondido_por_fkey" }),
  "reclamos_usuario_id_fkey_reverse": many(reclamos, { relationName: "reclamos_usuario_id_fkey" }),
  "saldos_bancarios_usuario_id_fkey_reverse": many(saldosBancarios, { relationName: "saldos_bancarios_usuario_id_fkey" }),
  "suspensiones_usuario_id_fkey_reverse": many(suspensiones, { relationName: "suspensiones_usuario_id_fkey" }),
  "suspensiones_usuario_reconexion_id_fkey_reverse": many(suspensiones, { relationName: "suspensiones_usuario_reconexion_id_fkey" }),
  "fk_usuarios_roles_usuario_junta_reverse": many(usuariosRoles, { relationName: "fk_usuarios_roles_usuario_junta" }),
}));

export const usuariosRolesRelations = relations(usuariosRoles, ({ one, many }) => ({
  "fk_usuarios_roles_rol_junta": one(roles, { fields: [usuariosRoles.rolId, usuariosRoles.juntaId], references: [roles.rolId, roles.juntaId], relationName: "fk_usuarios_roles_rol_junta" }),
  "fk_usuarios_roles_usuario_junta": one(usuarios, { fields: [usuariosRoles.usuarioId, usuariosRoles.juntaId], references: [usuarios.usuarioId, usuarios.juntaId], relationName: "fk_usuarios_roles_usuario_junta" }),
}));

export const tiposTarifaRelations = relations(tiposTarifa, ({ one, many }) => ({
  "tipos_tarifa_junta_id_fkey": one(juntas, { fields: [tiposTarifa.juntaId], references: [juntas.juntaId], relationName: "tipos_tarifa_junta_id_fkey" }),
  "fk_abonados_tipo_tarifa_reverse": many(abonados, { relationName: "fk_abonados_tipo_tarifa" }),
  "tarifas_tipo_tarifa_id_fkey_reverse": many(tarifas, { relationName: "tarifas_tipo_tarifa_id_fkey" }),
}));

export const tarifasRelations = relations(tarifas, ({ one, many }) => ({
  "tarifas_tipo_tarifa_id_fkey": one(tiposTarifa, { fields: [tarifas.tipoTarifaId], references: [tiposTarifa.tipoTarifaId], relationName: "tarifas_tipo_tarifa_id_fkey" }),
}));

export const abonadosRelations = relations(abonados, ({ one, many }) => ({
  "abonados_junta_id_fkey": one(juntas, { fields: [abonados.juntaId], references: [juntas.juntaId], relationName: "abonados_junta_id_fkey" }),
  "fk_abonados_tipo_tarifa": one(tiposTarifa, { fields: [abonados.tipoTarifaId, abonados.juntaId], references: [tiposTarifa.tipoTarifaId, tiposTarifa.juntaId], relationName: "fk_abonados_tipo_tarifa" }),
  "fk_conexiones_abonados_reverse": many(conexiones, { relationName: "fk_conexiones_abonados" }),
}));

export const asambleasRelations = relations(asambleas, ({ one, many }) => ({
  "asambleas_junta_id_fkey": one(juntas, { fields: [asambleas.juntaId], references: [juntas.juntaId], relationName: "asambleas_junta_id_fkey" }),
  "asambleas_usuario_id_fkey": one(usuarios, { fields: [asambleas.usuarioId], references: [usuarios.usuarioId], relationName: "asambleas_usuario_id_fkey" }),
  "fk_asistencia_asamblea_reverse": many(asistencias, { relationName: "fk_asistencia_asamblea" }),
  "fk_cargo_asamblea_reverse": many(cargos, { relationName: "fk_cargo_asamblea" }),
}));

export const conexionesRelations = relations(conexiones, ({ one, many }) => ({
  "conexiones_junta_id_fkey": one(juntas, { fields: [conexiones.juntaId], references: [juntas.juntaId], relationName: "conexiones_junta_id_fkey" }),
  "fk_conexiones_abonados": one(abonados, { fields: [conexiones.abonadoId, conexiones.juntaId], references: [abonados.abonadoId, abonados.juntaId], relationName: "fk_conexiones_abonados" }),
  "fk_conexiones_calles": one(calles, { fields: [conexiones.calleId, conexiones.sectorId], references: [calles.calleId, calles.sectorId], relationName: "fk_conexiones_calles" }),
  "fk_conexiones_sectores": one(sectores, { fields: [conexiones.sectorId, conexiones.juntaId], references: [sectores.sectorId, sectores.juntaId], relationName: "fk_conexiones_sectores" }),
  "fk_asistencia_conexion_reverse": many(asistencias, { relationName: "fk_asistencia_conexion" }),
  "fk_cargo_conexion_reverse": many(cargos, { relationName: "fk_cargo_conexion" }),
  "pagos_conexion_id_fkey_reverse": many(pagos, { relationName: "pagos_conexion_id_fkey" }),
  "reclamos_conexion_id_fkey_reverse": many(reclamos, { relationName: "reclamos_conexion_id_fkey" }),
  "suspensiones_conexion_id_fkey_reverse": many(suspensiones, { relationName: "suspensiones_conexion_id_fkey" }),
  "talonarios_conexion_id_fkey_reverse": many(talonarios, { relationName: "talonarios_conexion_id_fkey" }),
}));

export const interrupcionesRelations = relations(interrupciones, ({ one, many }) => ({
  "interrupciones_calle_id_fkey": one(calles, { fields: [interrupciones.calleId], references: [calles.calleId], relationName: "interrupciones_calle_id_fkey" }),
  "interrupciones_usuario_id_fkey": one(usuarios, { fields: [interrupciones.usuarioId], references: [usuarios.usuarioId], relationName: "interrupciones_usuario_id_fkey" }),
}));

export const suspensionesRelations = relations(suspensiones, ({ one, many }) => ({
  "fk_suspensiones_cargo_reconexion": one(cargos, { fields: [suspensiones.cargoReconexionId, suspensiones.conexionId], references: [cargos.cargoId, cargos.conexionId], relationName: "fk_suspensiones_cargo_reconexion" }),
  "suspensiones_conexion_id_fkey": one(conexiones, { fields: [suspensiones.conexionId], references: [conexiones.conexionId], relationName: "suspensiones_conexion_id_fkey" }),
  "suspensiones_usuario_id_fkey": one(usuarios, { fields: [suspensiones.usuarioId], references: [usuarios.usuarioId], relationName: "suspensiones_usuario_id_fkey" }),
  "suspensiones_usuario_reconexion_id_fkey": one(usuarios, { fields: [suspensiones.usuarioReconexionId], references: [usuarios.usuarioId], relationName: "suspensiones_usuario_reconexion_id_fkey" }),
}));

export const talonariosRelations = relations(talonarios, ({ one, many }) => ({
  "talonarios_conexion_id_fkey": one(conexiones, { fields: [talonarios.conexionId], references: [conexiones.conexionId], relationName: "talonarios_conexion_id_fkey" }),
  "fk_pago_talonario_reverse": many(pagos, { relationName: "fk_pago_talonario" }),
}));

export const cargosRelations = relations(cargos, ({ one, many }) => ({
  "cargos_junta_id_fkey": one(juntas, { fields: [cargos.juntaId], references: [juntas.juntaId], relationName: "cargos_junta_id_fkey" }),
  "cargos_usuario_id_fkey": one(usuarios, { fields: [cargos.usuarioId], references: [usuarios.usuarioId], relationName: "cargos_usuario_id_fkey" }),
  "fk_cargo_asamblea": one(asambleas, { fields: [cargos.asambleaId, cargos.juntaId], references: [asambleas.asambleaId, asambleas.juntaId], relationName: "fk_cargo_asamblea" }),
  "fk_cargo_conexion": one(conexiones, { fields: [cargos.conexionId, cargos.juntaId], references: [conexiones.conexionId, conexiones.juntaId], relationName: "fk_cargo_conexion" }),
  "fk_detalle_cargo_reverse": many(pagoDetalle, { relationName: "fk_detalle_cargo" }),
  "fk_suspensiones_cargo_reconexion_reverse": many(suspensiones, { relationName: "fk_suspensiones_cargo_reconexion" }),
}));

export const asistenciasRelations = relations(asistencias, ({ one, many }) => ({
  "asistencias_junta_id_fkey": one(juntas, { fields: [asistencias.juntaId], references: [juntas.juntaId], relationName: "asistencias_junta_id_fkey" }),
  "asistencias_usuario_id_fkey": one(usuarios, { fields: [asistencias.usuarioId], references: [usuarios.usuarioId], relationName: "asistencias_usuario_id_fkey" }),
  "fk_asistencia_asamblea": one(asambleas, { fields: [asistencias.asambleaId, asistencias.juntaId], references: [asambleas.asambleaId, asambleas.juntaId], relationName: "fk_asistencia_asamblea" }),
  "fk_asistencia_conexion": one(conexiones, { fields: [asistencias.conexionId, asistencias.juntaId], references: [conexiones.conexionId, conexiones.juntaId], relationName: "fk_asistencia_conexion" }),
}));

export const movimientosRelations = relations(movimientos, ({ one, many }) => ({
  "movimientos_categoria_id_fkey": one(categoriasFinancieras, { fields: [movimientos.categoriaId], references: [categoriasFinancieras.categoriaId], relationName: "movimientos_categoria_id_fkey" }),
  "movimientos_cuenta_id_fkey": one(cuentasBancarias, { fields: [movimientos.cuentaId], references: [cuentasBancarias.cuentaId], relationName: "movimientos_cuenta_id_fkey" }),
  "movimientos_pago_id_fkey": one(pagos, { fields: [movimientos.pagoId], references: [pagos.pagoId], relationName: "movimientos_pago_id_fkey" }),
  "movimientos_usuario_id_fkey": one(usuarios, { fields: [movimientos.usuarioId], references: [usuarios.usuarioId], relationName: "movimientos_usuario_id_fkey" }),
  "mantenimientos_movimiento_id_fkey_reverse": many(mantenimientos, { relationName: "mantenimientos_movimiento_id_fkey" }),
}));

export const reclamosRelations = relations(reclamos, ({ one, many }) => ({
  "reclamos_conexion_id_fkey": one(conexiones, { fields: [reclamos.conexionId], references: [conexiones.conexionId], relationName: "reclamos_conexion_id_fkey" }),
  "reclamos_respondido_por_fkey": one(usuarios, { fields: [reclamos.respondidoPor], references: [usuarios.usuarioId], relationName: "reclamos_respondido_por_fkey" }),
  "reclamos_usuario_id_fkey": one(usuarios, { fields: [reclamos.usuarioId], references: [usuarios.usuarioId], relationName: "reclamos_usuario_id_fkey" }),
}));

export const pagosRelations = relations(pagos, ({ one, many }) => ({
  "fk_pago_talonario": one(talonarios, { fields: [pagos.talonarioId, pagos.conexionId], references: [talonarios.talonarioId, talonarios.conexionId], relationName: "fk_pago_talonario" }),
  "pagos_conexion_id_fkey": one(conexiones, { fields: [pagos.conexionId], references: [conexiones.conexionId], relationName: "pagos_conexion_id_fkey" }),
  "pagos_usuario_id_fkey": one(usuarios, { fields: [pagos.usuarioId], references: [usuarios.usuarioId], relationName: "pagos_usuario_id_fkey" }),
  "movimientos_pago_id_fkey_reverse": many(movimientos, { relationName: "movimientos_pago_id_fkey" }),
  "fk_detalle_pago_reverse": many(pagoDetalle, { relationName: "fk_detalle_pago" }),
}));

export const pagoDetalleRelations = relations(pagoDetalle, ({ one, many }) => ({
  "fk_detalle_cargo": one(cargos, { fields: [pagoDetalle.cargoId, pagoDetalle.conexionId], references: [cargos.cargoId, cargos.conexionId], relationName: "fk_detalle_cargo" }),
  "fk_detalle_pago": one(pagos, { fields: [pagoDetalle.pagoId, pagoDetalle.conexionId], references: [pagos.pagoId, pagos.conexionId], relationName: "fk_detalle_pago" }),
}));

export const cuentasBancariasRelations = relations(cuentasBancarias, ({ one, many }) => ({
  "cuentas_bancarias_junta_id_fkey": one(juntas, { fields: [cuentasBancarias.juntaId], references: [juntas.juntaId], relationName: "cuentas_bancarias_junta_id_fkey" }),
  "movimientos_cuenta_id_fkey_reverse": many(movimientos, { relationName: "movimientos_cuenta_id_fkey" }),
  "saldos_bancarios_cuenta_id_fkey_reverse": many(saldosBancarios, { relationName: "saldos_bancarios_cuenta_id_fkey" }),
}));

export const categoriasFinancierasRelations = relations(categoriasFinancieras, ({ one, many }) => ({
  "movimientos_categoria_id_fkey_reverse": many(movimientos, { relationName: "movimientos_categoria_id_fkey" }),
}));

export const saldosBancariosRelations = relations(saldosBancarios, ({ one, many }) => ({
  "saldos_bancarios_cuenta_id_fkey": one(cuentasBancarias, { fields: [saldosBancarios.cuentaId], references: [cuentasBancarias.cuentaId], relationName: "saldos_bancarios_cuenta_id_fkey" }),
  "saldos_bancarios_usuario_id_fkey": one(usuarios, { fields: [saldosBancarios.usuarioId], references: [usuarios.usuarioId], relationName: "saldos_bancarios_usuario_id_fkey" }),
}));

export const mantenimientosRelations = relations(mantenimientos, ({ one, many }) => ({
  "fk_mantenimiento_sector": one(sectores, { fields: [mantenimientos.sectorId, mantenimientos.juntaId], references: [sectores.sectorId, sectores.juntaId], relationName: "fk_mantenimiento_sector" }),
  "mantenimientos_junta_id_fkey": one(juntas, { fields: [mantenimientos.juntaId], references: [juntas.juntaId], relationName: "mantenimientos_junta_id_fkey" }),
  "mantenimientos_movimiento_id_fkey": one(movimientos, { fields: [mantenimientos.movimientoId], references: [movimientos.movimientoId], relationName: "mantenimientos_movimiento_id_fkey" }),
  "mantenimientos_usuario_id_fkey": one(usuarios, { fields: [mantenimientos.usuarioId], references: [usuarios.usuarioId], relationName: "mantenimientos_usuario_id_fkey" }),
}));

export const authRefreshTokensRelations = relations(authRefreshTokens, ({ one, many }) => ({
  "auth_refresh_tokens_sesion_id_fkey": one(authSesiones, { fields: [authRefreshTokens.sesionId], references: [authSesiones.sesionId], relationName: "auth_refresh_tokens_sesion_id_fkey" }),
}));

export const authSesionesRelations = relations(authSesiones, ({ one, many }) => ({
  "auth_sesiones_usuario_id_fkey": one(usuarios, { fields: [authSesiones.usuarioId], references: [usuarios.usuarioId], relationName: "auth_sesiones_usuario_id_fkey" }),
  "auth_refresh_tokens_sesion_id_fkey_reverse": many(authRefreshTokens, { relationName: "auth_refresh_tokens_sesion_id_fkey" }),
}));

export const authRecuperacionesRelations = relations(authRecuperaciones, ({ one, many }) => ({
  "auth_recuperaciones_usuario_id_fkey": one(usuarios, { fields: [authRecuperaciones.usuarioId], references: [usuarios.usuarioId], relationName: "auth_recuperaciones_usuario_id_fkey" }),
}));

export const bitacoraRelations = relations(bitacora, ({ one, many }) => ({
  "bitacora_junta_id_fkey": one(juntas, { fields: [bitacora.juntaId], references: [juntas.juntaId], relationName: "bitacora_junta_id_fkey" }),
  "bitacora_usuario_id_fkey": one(usuarios, { fields: [bitacora.usuarioId], references: [usuarios.usuarioId], relationName: "bitacora_usuario_id_fkey" }),
}));
