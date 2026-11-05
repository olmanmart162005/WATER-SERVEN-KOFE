import { pgTable, customType, foreignKey, unique, check, integer, varchar, timestamp, smallint, numeric, uniqueIndex, boolean, index, date, bigint, uuid, jsonb, pgView, text } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });



export const calles = pgTable("calles", {
	calleId: integer("calle_id").primaryKey().generatedAlwaysAsIdentity({ name: "calles_calle_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	sectorId: integer("sector_id").notNull(),
	nombre: varchar({ length: 80 }).notNull(),
	estado: varchar({ length: 10 }).default('activo').notNull(),
}, (table) => [
	foreignKey({
			columns: [table.sectorId],
			foreignColumns: [sectores.sectorId],
			name: "calles_sector_id_fkey"
		}),
	unique("uq_calles_sector_nombre").on(table.nombre, table.sectorId),
	unique("uq_calles_id_sector").on(table.calleId, table.sectorId),
	check("calles_estado_check", sql`(estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[])`),
]);

export const juntas = pgTable("juntas", {
	juntaId: integer("junta_id").primaryKey().generatedAlwaysAsIdentity({ name: "juntas_junta_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	nombre: varchar({ length: 150 }).notNull(),
	direccion: varchar({ length: 250 }),
	personeriaJuridica: varchar("personeria_juridica", { length: 100 }),
	telefono: varchar({ length: 20 }),
	correo: varchar({ length: 120 }),
	logo: bytea("logo"),
	estado: varchar({ length: 10 }).default('activo').notNull(),
	fechaCreacion: timestamp("fecha_creacion", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	mesesSuspension: smallint("meses_suspension").default(3).notNull(),
	costoReconexion: numeric("costo_reconexion", { precision: 12, scale:  2 }).default('0').notNull(),
	costoPegue: numeric("costo_pegue", { precision: 12, scale:  2 }).default('0').notNull(),
	multaInasistencia: numeric("multa_inasistencia", { precision: 12, scale:  2 }).default('0').notNull(),
	costoReposicionTalonario: numeric("costo_reposicion_talonario", { precision: 12, scale:  2 }).default('0').notNull(),
	diaVencimientoMes: smallint("dia_vencimiento_mes").default(15).notNull(),
}, (table) => [
	check("juntas_costo_pegue_check", sql`costo_pegue >= (0)::numeric`),
	check("juntas_costo_reconexion_check", sql`costo_reconexion >= (0)::numeric`),
	check("juntas_costo_reposicion_talonario_check", sql`costo_reposicion_talonario >= (0)::numeric`),
	check("juntas_dia_vencimiento_mes_check", sql`(dia_vencimiento_mes >= 1) AND (dia_vencimiento_mes <= 28)`),
	check("juntas_estado_check", sql`(estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[])`),
	check("juntas_meses_suspension_check", sql`meses_suspension > 0`),
	check("juntas_multa_inasistencia_check", sql`multa_inasistencia >= (0)::numeric`),
]);

export const sectores = pgTable("sectores", {
	sectorId: integer("sector_id").primaryKey().generatedAlwaysAsIdentity({ name: "sectores_sector_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	juntaId: integer("junta_id").notNull(),
	nombre: varchar({ length: 80 }).notNull(),
	estado: varchar({ length: 10 }).default('activo').notNull(),
}, (table) => [
	foreignKey({
			columns: [table.juntaId],
			foreignColumns: [juntas.juntaId],
			name: "sectores_junta_id_fkey"
		}),
	unique("uq_sectores_junta_nombre").on(table.juntaId, table.nombre),
	unique("uq_sectores_id_junta").on(table.juntaId, table.sectorId),
	check("sectores_estado_check", sql`(estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[])`),
]);

export const roles = pgTable("roles", {
	rolId: integer("rol_id").primaryKey().generatedAlwaysAsIdentity({ name: "roles_rol_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	juntaId: integer("junta_id").notNull(),
	codigo: varchar({ length: 30 }).notNull(),
	nombre: varchar({ length: 60 }).notNull(),
	descripcion: varchar({ length: 200 }),
	estado: varchar({ length: 10 }).default('activo').notNull(),
}, (table) => [
	foreignKey({
			columns: [table.juntaId],
			foreignColumns: [juntas.juntaId],
			name: "roles_junta_id_fkey"
		}),
	unique("roles_codigo_key").on(table.codigo),
	unique("uq_roles_id_junta").on(table.juntaId, table.rolId),
	check("roles_estado_check", sql`(estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[])`),
]);

export const usuarios = pgTable("usuarios", {
	usuarioId: integer("usuario_id").primaryKey().generatedAlwaysAsIdentity({ name: "usuarios_usuario_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	usuario: varchar({ length: 50 }).notNull(),
	juntaId: integer("junta_id").notNull(),
	correo: varchar({ length: 120 }).notNull(),
	contrasenaHash: varchar("contrasena_hash", { length: 255 }).notNull(),
	primerNombre: varchar("primer_nombre", { length: 150 }).notNull(),
	segundoNombre: varchar("segundo_nombre", { length: 150 }),
	primerApellido: varchar("primer_apellido", { length: 150 }).notNull(),
	segundoApellido: varchar("segundo_apellido", { length: 150 }),
	estado: varchar({ length: 10 }).default('activo').notNull(),
	debeCambiarPassword: boolean("debe_cambiar_password").default(true).notNull(),
	ultimoAcceso: timestamp("ultimo_acceso", { withTimezone: true, mode: 'string' }),
	fechaCreacion: timestamp("fecha_creacion", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	authVersion: integer("auth_version").default(1).notNull(),
}, (table) => [
	uniqueIndex("ux_usuarios_correo_norm").using("btree", sql.raw("lower(btrim((correo)::text))")),
	uniqueIndex("ux_usuarios_usuario_norm").using("btree", sql.raw("lower(btrim((usuario)::text))")),
	foreignKey({
			columns: [table.juntaId],
			foreignColumns: [juntas.juntaId],
			name: "usuarios_junta_id_fkey"
		}),
	unique("usuarios_usuario_key").on(table.usuario),
	unique("usuarios_correo_key").on(table.correo),
	unique("uq_usuarios_id_junta").on(table.juntaId, table.usuarioId),
	check("usuarios_estado_check", sql`(estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[])`),
]);

export const usuariosRoles = pgTable("usuarios_roles", {
	usuarioRolId: integer("usuario_rol_id").primaryKey().generatedAlwaysAsIdentity({ name: "usuarios_roles_usuario_rol_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	usuarioId: integer("usuario_id").notNull(),
	rolId: integer("rol_id").notNull(),
	juntaId: integer("junta_id").notNull(),
}, (table) => [
	index("ix_usuarios_roles_rol").using("btree", sql.raw("rol_id")),
	foreignKey({
			columns: [table.rolId, table.juntaId],
			foreignColumns: [roles.rolId, roles.juntaId],
			name: "fk_usuarios_roles_rol_junta"
		}),
	foreignKey({
			columns: [table.usuarioId, table.juntaId],
			foreignColumns: [usuarios.usuarioId, usuarios.juntaId],
			name: "fk_usuarios_roles_usuario_junta"
		}),
	unique("uq_usuarios_roles").on(table.rolId, table.usuarioId),
]);

export const tiposTarifa = pgTable("tipos_tarifa", {
	tipoTarifaId: integer("tipo_tarifa_id").primaryKey().generatedAlwaysAsIdentity({ name: "tipos_tarifa_tipo_tarifa_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	juntaId: integer("junta_id").notNull(),
	codigo: varchar({ length: 30 }).notNull(),
	nombre: varchar({ length: 60 }).notNull(),
	descripcion: varchar({ length: 200 }),
	estado: varchar({ length: 10 }).default('activo').notNull(),
}, (table) => [
	foreignKey({
			columns: [table.juntaId],
			foreignColumns: [juntas.juntaId],
			name: "tipos_tarifa_junta_id_fkey"
		}),
	unique("uq_tipos_tarifa_junta_codigo").on(table.codigo, table.juntaId),
	unique("uq_tipos_tarifa_junta_nombre").on(table.juntaId, table.nombre),
	unique("uq_tipos_tarifa_id_junta").on(table.juntaId, table.tipoTarifaId),
	check("tipos_tarifa_estado_check", sql`(estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[])`),
]);

export const tarifas = pgTable("tarifas", {
	tarifaId: integer("tarifa_id").primaryKey().generatedAlwaysAsIdentity({ name: "tarifas_tarifa_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	tipoTarifaId: integer("tipo_tarifa_id").notNull(),
	montoMensual: numeric("monto_mensual", { precision: 12, scale:  2 }).notNull(),
	vigenteDesde: date("vigente_desde").notNull(),
	vigenteHasta: date("vigente_hasta"),
}, (table) => [
	foreignKey({
			columns: [table.tipoTarifaId],
			foreignColumns: [tiposTarifa.tipoTarifaId],
			name: "tarifas_tipo_tarifa_id_fkey"
		}),
	check("ck_tarifas_vigencia", sql`(vigente_hasta IS NULL) OR (vigente_hasta >= vigente_desde)`),
	check("tarifas_monto_mensual_check", sql`monto_mensual > (0)::numeric`),
]);

export const abonados = pgTable("abonados", {
	abonadoId: integer("abonado_id").primaryKey().generatedAlwaysAsIdentity({ name: "abonados_abonado_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	juntaId: integer("junta_id").notNull(),
	tipoTarifaId: integer("tipo_tarifa_id").notNull(),
	primerNombre: varchar("primer_nombre", { length: 150 }).notNull(),
	segundoNombre: varchar("segundo_nombre", { length: 150 }),
	primerApellido: varchar("primer_apellido", { length: 150 }).notNull(),
	segundoApellido: varchar("segundo_apellido", { length: 150 }),
	dni: varchar({ length: 15 }).notNull(),
	telefono: varchar({ length: 20 }),
	correo: varchar({ length: 120 }),
	estado: varchar({ length: 10 }).default('activo').notNull(),
	fechaRegistro: timestamp("fecha_registro", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.juntaId],
			foreignColumns: [juntas.juntaId],
			name: "abonados_junta_id_fkey"
		}),
	foreignKey({
			columns: [table.tipoTarifaId, table.juntaId],
			foreignColumns: [tiposTarifa.tipoTarifaId, tiposTarifa.juntaId],
			name: "fk_abonados_tipo_tarifa"
		}),
	unique("uq_abonados_junta_dni").on(table.dni, table.juntaId),
	unique("uq_abonados_id_junta").on(table.abonadoId, table.juntaId),
	check("abonados_estado_check", sql`(estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[])`),
]);

export const asambleas = pgTable("asambleas", {
	asambleaId: integer("asamblea_id").primaryKey().generatedAlwaysAsIdentity({ name: "asambleas_asamblea_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	juntaId: integer("junta_id").notNull(),
	titulo: varchar({ length: 150 }).notNull(),
	tipo: varchar({ length: 15 }).notNull(),
	fechaHora: timestamp("fecha_hora", { withTimezone: true, mode: 'string' }).notNull(),
	lugar: varchar({ length: 150 }),
	montoMulta: numeric("monto_multa", { precision: 12, scale:  2 }).default('0').notNull(),
	qrToken: varchar("qr_token", { length: 64 }).notNull(),
	estado: varchar({ length: 12 }).default('programada').notNull(),
	multasGeneradas: boolean("multas_generadas").default(false).notNull(),
	usuarioId: integer("usuario_id").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.juntaId],
			foreignColumns: [juntas.juntaId],
			name: "asambleas_junta_id_fkey"
		}),
	foreignKey({
			columns: [table.usuarioId],
			foreignColumns: [usuarios.usuarioId],
			name: "asambleas_usuario_id_fkey"
		}),
	unique("asambleas_qr_token_key").on(table.qrToken),
	unique("asambleas_asamblea_id_junta_id_key").on(table.asambleaId, table.juntaId),
	check("asambleas_estado_check", sql`(estado)::text = ANY ((ARRAY['programada'::character varying, 'en_curso'::character varying, 'cerrada'::character varying, 'cancelada'::character varying])::text[])`),
	check("asambleas_monto_multa_check", sql`monto_multa >= (0)::numeric`),
	check("asambleas_tipo_check", sql`(tipo)::text = ANY ((ARRAY['ordinaria'::character varying, 'extraordinaria'::character varying])::text[])`),
]);

export const conexiones = pgTable("conexiones", {
	conexionId: integer("conexion_id").primaryKey().generatedAlwaysAsIdentity({ name: "conexiones_conexion_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	juntaId: integer("junta_id").notNull(),
	sectorId: integer("sector_id").notNull(),
	calleId: integer("calle_id").notNull(),
	abonadoId: integer("abonado_id").notNull(),
	codigo: varchar({ length: 10 }).notNull(),
	direccion: varchar({ length: 200 }).notNull(),
	estado: varchar({ length: 15 }).default('solicitada').notNull(),
	fechaSolicitud: date("fecha_solicitud").default(sql`CURRENT_DATE`).notNull(),
	fechaAlta: date("fecha_alta"),
	requisitosCompletos: boolean("requisitos_completos").default(false).notNull(),
	observaciones: varchar({ length: 300 }),
}, (table) => [
	foreignKey({
			columns: [table.juntaId],
			foreignColumns: [juntas.juntaId],
			name: "conexiones_junta_id_fkey"
		}),
	foreignKey({
			columns: [table.abonadoId, table.juntaId],
			foreignColumns: [abonados.abonadoId, abonados.juntaId],
			name: "fk_conexiones_abonados"
		}),
	foreignKey({
			columns: [table.calleId, table.sectorId],
			foreignColumns: [calles.calleId, calles.sectorId],
			name: "fk_conexiones_calles"
		}),
	foreignKey({
			columns: [table.sectorId, table.juntaId],
			foreignColumns: [sectores.sectorId, sectores.juntaId],
			name: "fk_conexiones_sectores"
		}),
	unique("uq_conexiones_junta_codigo").on(table.codigo, table.juntaId),
	unique("uq_conexiones_id_junta").on(table.conexionId, table.juntaId),
	check("ck_conexiones_fechas", sql`(fecha_alta IS NULL) OR (fecha_alta >= fecha_solicitud)`),
	check("conexiones_estado_check", sql`(estado)::text = ANY ((ARRAY['solicitada'::character varying, 'activa'::character varying, 'suspendida'::character varying, 'cancelada'::character varying])::text[])`),
]);

export const interrupciones = pgTable("interrupciones", {
	interrupcionId: integer("interrupcion_id").primaryKey().generatedAlwaysAsIdentity({ name: "interrupciones_interrupcion_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	calleId: integer("calle_id").notNull(),
	motivo: varchar({ length: 250 }).notNull(),
	programada: boolean().default(true).notNull(),
	fechaInicio: timestamp("fecha_inicio", { withTimezone: true, mode: 'string' }).notNull(),
	fechaFin: timestamp("fecha_fin", { withTimezone: true, mode: 'string' }),
	notificada: boolean().default(false).notNull(),
	medioNotificacion: varchar("medio_notificacion", { length: 80 }),
	usuarioId: integer("usuario_id").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.calleId],
			foreignColumns: [calles.calleId],
			name: "interrupciones_calle_id_fkey"
		}),
	foreignKey({
			columns: [table.usuarioId],
			foreignColumns: [usuarios.usuarioId],
			name: "interrupciones_usuario_id_fkey"
		}),
	check("ck_interrupciones_fechas", sql`(fecha_fin IS NULL) OR (fecha_fin > fecha_inicio)`),
]);

export const suspensiones = pgTable("suspensiones", {
	suspensionId: integer("suspension_id").primaryKey().generatedAlwaysAsIdentity({ name: "suspensiones_suspension_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	conexionId: integer("conexion_id").notNull(),
	fechaSuspension: date("fecha_suspension").default(sql`CURRENT_DATE`).notNull(),
	motivo: varchar({ length: 200 }).notNull(),
	mesesAdeudados: smallint("meses_adeudados"),
	fechaReconexion: date("fecha_reconexion"),
	usuarioId: integer("usuario_id").notNull(),
	usuarioReconexionId: integer("usuario_reconexion_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	cargoReconexionId: bigint("cargo_reconexion_id", { mode: "number" }),
}, (table) => [
	uniqueIndex("ux_suspension_abierta").using("btree", sql.raw("conexion_id")).where(sql.raw("(fecha_reconexion IS NULL)")),
	foreignKey({
			columns: [table.cargoReconexionId, table.conexionId],
			foreignColumns: [cargos.cargoId, cargos.conexionId],
			name: "fk_suspensiones_cargo_reconexion"
		}),
	foreignKey({
			columns: [table.conexionId],
			foreignColumns: [conexiones.conexionId],
			name: "suspensiones_conexion_id_fkey"
		}),
	foreignKey({
			columns: [table.usuarioId],
			foreignColumns: [usuarios.usuarioId],
			name: "suspensiones_usuario_id_fkey"
		}),
	foreignKey({
			columns: [table.usuarioReconexionId],
			foreignColumns: [usuarios.usuarioId],
			name: "suspensiones_usuario_reconexion_id_fkey"
		}),
	check("ck_suspensiones_fechas", sql`(fecha_reconexion IS NULL) OR (fecha_reconexion >= fecha_suspension)`),
	check("suspensiones_meses_adeudados_check", sql`(meses_adeudados IS NULL) OR (meses_adeudados >= 0)`),
]);

export const talonarios = pgTable("talonarios", {
	talonarioId: integer("talonario_id").primaryKey().generatedAlwaysAsIdentity({ name: "talonarios_talonario_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	conexionId: integer("conexion_id").notNull(),
	anio: smallint().notNull(),
	fechaEntrega: date("fecha_entrega").default(sql`CURRENT_DATE`).notNull(),
	esReposicion: boolean("es_reposicion").default(false).notNull(),
	observaciones: varchar({ length: 200 }),
}, (table) => [
	uniqueIndex("ux_talonario_normal_anio").using("btree", sql.raw("conexion_id"), sql.raw("anio")).where(sql.raw("(es_reposicion = false)")),
	foreignKey({
			columns: [table.conexionId],
			foreignColumns: [conexiones.conexionId],
			name: "talonarios_conexion_id_fkey"
		}),
	unique("talonarios_talonario_id_conexion_id_key").on(table.conexionId, table.talonarioId),
]);

export const cargos = pgTable("cargos", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	cargoId: bigint("cargo_id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "cargos_cargo_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	juntaId: integer("junta_id").notNull(),
	conexionId: integer("conexion_id").notNull(),
	asambleaId: integer("asamblea_id"),
	tipo: varchar({ length: 25 }).notNull(),
	periodo: date(),
	descripcion: varchar({ length: 200 }),
	monto: numeric({ precision: 12, scale:  2 }).notNull(),
	fechaEmision: date("fecha_emision").default(sql`CURRENT_DATE`).notNull(),
	fechaVencimiento: date("fecha_vencimiento").notNull(),
	estado: varchar({ length: 10 }).default('pendiente').notNull(),
	usuarioId: integer("usuario_id").notNull(),
}, (table) => [
	uniqueIndex("ux_cargo_mensualidad").using("btree", sql.raw("conexion_id"), sql.raw("periodo")).where(sql.raw("(((tipo)::text = 'mensualidad'::text) AND ((estado)::text <> 'anulado'::text))")),
	uniqueIndex("ux_cargo_multa").using("btree", sql.raw("conexion_id"), sql.raw("asamblea_id")).where(sql.raw("(((tipo)::text = 'multa'::text) AND ((estado)::text <> 'anulado'::text))")),
	foreignKey({
			columns: [table.juntaId],
			foreignColumns: [juntas.juntaId],
			name: "cargos_junta_id_fkey"
		}),
	foreignKey({
			columns: [table.usuarioId],
			foreignColumns: [usuarios.usuarioId],
			name: "cargos_usuario_id_fkey"
		}),
	foreignKey({
			columns: [table.asambleaId, table.juntaId],
			foreignColumns: [asambleas.asambleaId, asambleas.juntaId],
			name: "fk_cargo_asamblea"
		}),
	foreignKey({
			columns: [table.conexionId, table.juntaId],
			foreignColumns: [conexiones.conexionId, conexiones.juntaId],
			name: "fk_cargo_conexion"
		}),
	unique("cargos_cargo_id_conexion_id_key").on(table.cargoId, table.conexionId),
	check("cargos_check", sql`fecha_vencimiento >= fecha_emision`),
	check("cargos_check1", sql`((tipo)::text <> 'mensualidad'::text) OR (periodo IS NOT NULL)`),
	check("cargos_check2", sql`((tipo)::text <> 'multa'::text) OR (asamblea_id IS NOT NULL)`),
	check("cargos_estado_check", sql`(estado)::text = ANY ((ARRAY['pendiente'::character varying, 'parcial'::character varying, 'pagado'::character varying, 'anulado'::character varying])::text[])`),
	check("cargos_monto_check", sql`monto > (0)::numeric`),
	check("cargos_tipo_check", sql`(tipo)::text = ANY ((ARRAY['mensualidad'::character varying, 'reconexion'::character varying, 'pegue'::character varying, 'multa'::character varying, 'reposicion_talonario'::character varying])::text[])`),
]);

export const asistencias = pgTable("asistencias", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	asistenciaId: bigint("asistencia_id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "asistencias_asistencia_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	juntaId: integer("junta_id").notNull(),
	asambleaId: integer("asamblea_id").notNull(),
	conexionId: integer("conexion_id").notNull(),
	estado: varchar({ length: 12 }).notNull(),
	asistenteNombre: varchar("asistente_nombre", { length: 150 }),
	metodo: varchar({ length: 10 }).default('manual').notNull(),
	horaRegistro: timestamp("hora_registro", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	motivoJustificacion: varchar("motivo_justificacion", { length: 250 }),
	usuarioId: integer("usuario_id").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.juntaId],
			foreignColumns: [juntas.juntaId],
			name: "asistencias_junta_id_fkey"
		}),
	foreignKey({
			columns: [table.usuarioId],
			foreignColumns: [usuarios.usuarioId],
			name: "asistencias_usuario_id_fkey"
		}),
	foreignKey({
			columns: [table.asambleaId, table.juntaId],
			foreignColumns: [asambleas.asambleaId, asambleas.juntaId],
			name: "fk_asistencia_asamblea"
		}),
	foreignKey({
			columns: [table.conexionId, table.juntaId],
			foreignColumns: [conexiones.conexionId, conexiones.juntaId],
			name: "fk_asistencia_conexion"
		}),
	unique("asistencias_asamblea_id_conexion_id_key").on(table.asambleaId, table.conexionId),
	check("asistencias_estado_check", sql`(estado)::text = ANY ((ARRAY['presente'::character varying, 'ausente'::character varying, 'justificado'::character varying, 'tarde'::character varying])::text[])`),
	check("asistencias_metodo_check", sql`(metodo)::text = ANY ((ARRAY['qr'::character varying, 'manual'::character varying])::text[])`),
]);

export const movimientos = pgTable("movimientos", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	movimientoId: bigint("movimiento_id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "movimientos_movimiento_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	categoriaId: integer("categoria_id").notNull(),
	cuentaId: integer("cuenta_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	pagoId: bigint("pago_id", { mode: "number" }),
	fecha: date().default(sql`CURRENT_DATE`).notNull(),
	monto: numeric({ precision: 12, scale:  2 }).notNull(),
	descripcion: varchar({ length: 250 }).notNull(),
	comprobanteRef: varchar("comprobante_ref", { length: 60 }),
	estado: varchar({ length: 10 }).default('registrado').notNull(),
	usuarioId: integer("usuario_id").notNull(),
	fechaRegistro: timestamp("fecha_registro", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	uniqueIndex("ux_movimiento_pago").using("btree", sql.raw("pago_id")).where(sql.raw("(pago_id IS NOT NULL)")),
	foreignKey({
			columns: [table.categoriaId],
			foreignColumns: [categoriasFinancieras.categoriaId],
			name: "movimientos_categoria_id_fkey"
		}),
	foreignKey({
			columns: [table.cuentaId],
			foreignColumns: [cuentasBancarias.cuentaId],
			name: "movimientos_cuenta_id_fkey"
		}),
	foreignKey({
			columns: [table.pagoId],
			foreignColumns: [pagos.pagoId],
			name: "movimientos_pago_id_fkey"
		}),
	foreignKey({
			columns: [table.usuarioId],
			foreignColumns: [usuarios.usuarioId],
			name: "movimientos_usuario_id_fkey"
		}),
	check("movimientos_estado_check", sql`(estado)::text = ANY ((ARRAY['registrado'::character varying, 'anulado'::character varying])::text[])`),
	check("movimientos_monto_check", sql`monto > (0)::numeric`),
]);

export const reclamos = pgTable("reclamos", {
	reclamoId: integer("reclamo_id").primaryKey().generatedAlwaysAsIdentity({ name: "reclamos_reclamo_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	conexionId: integer("conexion_id").notNull(),
	tipo: varchar({ length: 10 }).notNull(),
	descripcion: varchar({ length: 500 }).notNull(),
	estado: varchar({ length: 12 }).default('abierto').notNull(),
	fecha: timestamp({ withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	respuesta: varchar({ length: 500 }),
	fechaRespuesta: timestamp("fecha_respuesta", { withTimezone: true, mode: 'string' }),
	foto: bytea("foto"),
	usuarioId: integer("usuario_id").notNull(),
	respondidoPor: integer("respondido_por"),
}, (table) => [
	foreignKey({
			columns: [table.conexionId],
			foreignColumns: [conexiones.conexionId],
			name: "reclamos_conexion_id_fkey"
		}),
	foreignKey({
			columns: [table.respondidoPor],
			foreignColumns: [usuarios.usuarioId],
			name: "reclamos_respondido_por_fkey"
		}),
	foreignKey({
			columns: [table.usuarioId],
			foreignColumns: [usuarios.usuarioId],
			name: "reclamos_usuario_id_fkey"
		}),
	check("reclamos_check", sql`(fecha_respuesta IS NULL) OR (fecha_respuesta >= fecha)`),
	check("reclamos_estado_check", sql`(estado)::text = ANY ((ARRAY['abierto'::character varying, 'en_proceso'::character varying, 'resuelto'::character varying, 'rechazado'::character varying])::text[])`),
	check("reclamos_tipo_check", sql`(tipo)::text = ANY ((ARRAY['fuga'::character varying, 'sin_agua'::character varying, 'calidad'::character varying, 'cobro'::character varying, 'otro'::character varying])::text[])`),
]);

export const pagos = pgTable("pagos", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	pagoId: bigint("pago_id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "pagos_pago_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	conexionId: integer("conexion_id").notNull(),
	talonarioId: integer("talonario_id"),
	numeroRecibo: varchar("numero_recibo", { length: 30 }).notNull(),
	fechaPago: date("fecha_pago").default(sql`CURRENT_DATE`).notNull(),
	total: numeric({ precision: 12, scale:  2 }).notNull(),
	metodo: varchar({ length: 15 }).notNull(),
	referenciaComprobante: varchar("referencia_comprobante", { length: 60 }),
	estado: varchar({ length: 10 }).default('registrado').notNull(),
	descripcion: varchar({ length: 200 }),
	usuarioId: integer("usuario_id").notNull(),
	fechaRegistro: timestamp("fecha_registro", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	uniqueIndex("ux_pago_recibo_talonario").using("btree", sql.raw("talonario_id"), sql.raw("numero_recibo")).where(sql.raw("(talonario_id IS NOT NULL)")),
	foreignKey({
			columns: [table.talonarioId, table.conexionId],
			foreignColumns: [talonarios.talonarioId, talonarios.conexionId],
			name: "fk_pago_talonario"
		}),
	foreignKey({
			columns: [table.conexionId],
			foreignColumns: [conexiones.conexionId],
			name: "pagos_conexion_id_fkey"
		}),
	foreignKey({
			columns: [table.usuarioId],
			foreignColumns: [usuarios.usuarioId],
			name: "pagos_usuario_id_fkey"
		}),
	unique("pagos_pago_id_conexion_id_key").on(table.conexionId, table.pagoId),
	check("pagos_check", sql`((metodo)::text = 'efectivo'::text) OR (referencia_comprobante IS NOT NULL)`),
	check("pagos_estado_check", sql`(estado)::text = ANY ((ARRAY['registrado'::character varying, 'anulado'::character varying])::text[])`),
	check("pagos_metodo_check", sql`(metodo)::text = ANY ((ARRAY['efectivo'::character varying, 'transferencia'::character varying, 'deposito'::character varying, 'cheque'::character varying])::text[])`),
	check("pagos_total_check", sql`total > (0)::numeric`),
]);

export const pagoDetalle = pgTable("pago_detalle", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	pagoDetalleId: bigint("pago_detalle_id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "pago_detalle_pago_detalle_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	pagoId: bigint("pago_id", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	cargoId: bigint("cargo_id", { mode: "number" }).notNull(),
	conexionId: integer("conexion_id").notNull(),
	montoAplicado: numeric("monto_aplicado", { precision: 12, scale:  2 }).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.cargoId, table.conexionId],
			foreignColumns: [cargos.cargoId, cargos.conexionId],
			name: "fk_detalle_cargo"
		}),
	foreignKey({
			columns: [table.pagoId, table.conexionId],
			foreignColumns: [pagos.pagoId, pagos.conexionId],
			name: "fk_detalle_pago"
		}),
	unique("pago_detalle_pago_id_cargo_id_key").on(table.cargoId, table.pagoId),
	check("pago_detalle_monto_aplicado_check", sql`monto_aplicado > (0)::numeric`),
]);

export const cuentasBancarias = pgTable("cuentas_bancarias", {
	cuentaId: integer("cuenta_id").primaryKey().generatedAlwaysAsIdentity({ name: "cuentas_bancarias_cuenta_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	juntaId: integer("junta_id").notNull(),
	banco: varchar({ length: 80 }),
	numeroCuenta: varchar("numero_cuenta", { length: 30 }),
	tipo: varchar({ length: 10 }).notNull(),
	alias: varchar({ length: 60 }),
	estado: varchar({ length: 10 }).default('activo').notNull(),
}, (table) => [
	uniqueIndex("ux_cuenta_junta_banco_numero").using("btree", sql.raw("junta_id"), sql.raw("banco"), sql.raw("numero_cuenta")).where(sql.raw("((banco IS NOT NULL) AND (numero_cuenta IS NOT NULL))")),
	foreignKey({
			columns: [table.juntaId],
			foreignColumns: [juntas.juntaId],
			name: "cuentas_bancarias_junta_id_fkey"
		}),
	check("cuentas_bancarias_check", sql`((tipo)::text = 'caja'::text) OR ((banco IS NOT NULL) AND (numero_cuenta IS NOT NULL))`),
	check("cuentas_bancarias_estado_check", sql`(estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[])`),
	check("cuentas_bancarias_tipo_check", sql`(tipo)::text = ANY ((ARRAY['ahorro'::character varying, 'corriente'::character varying, 'caja'::character varying])::text[])`),
]);

export const categoriasFinancieras = pgTable("categorias_financieras", {
	categoriaId: integer("categoria_id").primaryKey().generatedAlwaysAsIdentity({ name: "categorias_financieras_categoria_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	nombre: varchar({ length: 80 }).notNull(),
	tipo: varchar({ length: 7 }).notNull(),
	estado: varchar({ length: 10 }).default('activo').notNull(),
}, (table) => [
	unique("categorias_financieras_nombre_tipo_key").on(table.nombre, table.tipo),
	check("categorias_financieras_estado_check", sql`(estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[])`),
	check("categorias_financieras_tipo_check", sql`(tipo)::text = ANY ((ARRAY['ingreso'::character varying, 'egreso'::character varying])::text[])`),
]);

export const saldosBancarios = pgTable("saldos_bancarios", {
	saldoId: integer("saldo_id").primaryKey().generatedAlwaysAsIdentity({ name: "saldos_bancarios_saldo_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	cuentaId: integer("cuenta_id").notNull(),
	fechaCorte: date("fecha_corte").notNull(),
	saldo: numeric({ precision: 14, scale:  2 }).notNull(),
	usuarioId: integer("usuario_id").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.cuentaId],
			foreignColumns: [cuentasBancarias.cuentaId],
			name: "saldos_bancarios_cuenta_id_fkey"
		}),
	foreignKey({
			columns: [table.usuarioId],
			foreignColumns: [usuarios.usuarioId],
			name: "saldos_bancarios_usuario_id_fkey"
		}),
	unique("saldos_bancarios_cuenta_id_fecha_corte_key").on(table.cuentaId, table.fechaCorte),
]);

export const mantenimientos = pgTable("mantenimientos", {
	mantenimientoId: integer("mantenimiento_id").primaryKey().generatedAlwaysAsIdentity({ name: "mantenimientos_mantenimiento_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	juntaId: integer("junta_id").notNull(),
	sectorId: integer("sector_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	movimientoId: bigint("movimiento_id", { mode: "number" }),
	titulo: varchar({ length: 150 }).notNull(),
	descripcion: varchar({ length: 500 }),
	tipo: varchar({ length: 10 }).notNull(),
	fechaReporte: date("fecha_reporte").default(sql`CURRENT_DATE`).notNull(),
	fechaResolucion: date("fecha_resolucion"),
	estado: varchar({ length: 12 }).default('pendiente').notNull(),
	costo: numeric({ precision: 12, scale:  2 }).default('0').notNull(),
	responsable: varchar({ length: 100 }),
	foto: bytea("foto"),
	usuarioId: integer("usuario_id").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.sectorId, table.juntaId],
			foreignColumns: [sectores.sectorId, sectores.juntaId],
			name: "fk_mantenimiento_sector"
		}),
	foreignKey({
			columns: [table.juntaId],
			foreignColumns: [juntas.juntaId],
			name: "mantenimientos_junta_id_fkey"
		}),
	foreignKey({
			columns: [table.movimientoId],
			foreignColumns: [movimientos.movimientoId],
			name: "mantenimientos_movimiento_id_fkey"
		}),
	foreignKey({
			columns: [table.usuarioId],
			foreignColumns: [usuarios.usuarioId],
			name: "mantenimientos_usuario_id_fkey"
		}),
	check("mantenimientos_check", sql`(fecha_resolucion IS NULL) OR (fecha_resolucion >= fecha_reporte)`),
	check("mantenimientos_costo_check", sql`costo >= (0)::numeric`),
	check("mantenimientos_estado_check", sql`(estado)::text = ANY ((ARRAY['pendiente'::character varying, 'en_proceso'::character varying, 'resuelto'::character varying, 'cancelado'::character varying])::text[])`),
	check("mantenimientos_tipo_check", sql`(tipo)::text = ANY ((ARRAY['preventivo'::character varying, 'correctivo'::character varying])::text[])`),
]);

export const authRefreshTokens = pgTable("auth_refresh_tokens", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	refreshId: bigint("refresh_id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "auth_refresh_tokens_refresh_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	sesionId: uuid("sesion_id").notNull(),
	tokenHash: varchar("token_hash", { length: 64 }).notNull(),
	creadoEn: timestamp("creado_en", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	expiraEn: timestamp("expira_en", { withTimezone: true, mode: 'string' }).notNull(),
	consumidoEn: timestamp("consumido_en", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("ix_auth_refresh_expira").using("btree", sql.raw("expira_en")),
	index("ix_auth_refresh_sesion").using("btree", sql.raw("sesion_id")),
	foreignKey({
			columns: [table.sesionId],
			foreignColumns: [authSesiones.sesionId],
			name: "auth_refresh_tokens_sesion_id_fkey"
		}).onDelete("cascade"),
	unique("auth_refresh_tokens_token_hash_key").on(table.tokenHash),
	check("ck_auth_refresh_vigencia", sql`expira_en > creado_en`),
]);

export const authSesiones = pgTable("auth_sesiones", {
	sesionId: uuid("sesion_id").defaultRandom().primaryKey().notNull(),
	usuarioId: integer("usuario_id").notNull(),
	authVersion: integer("auth_version").notNull(),
	creadaEn: timestamp("creada_en", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	ultimoUso: timestamp("ultimo_uso", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	expiraEn: timestamp("expira_en", { withTimezone: true, mode: 'string' }).notNull(),
	revocadaEn: timestamp("revocada_en", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("ix_auth_sesiones_activas").using("btree", sql.raw("usuario_id")).where(sql.raw("(revocada_en IS NULL)")),
	index("ix_auth_sesiones_expira").using("btree", sql.raw("expira_en")),
	index("ix_auth_sesiones_usuario").using("btree", sql.raw("usuario_id")),
	foreignKey({
			columns: [table.usuarioId],
			foreignColumns: [usuarios.usuarioId],
			name: "auth_sesiones_usuario_id_fkey"
		}),
	check("ck_auth_sesiones_vigencia", sql`expira_en > creada_en`),
]);

export const authRecuperaciones = pgTable("auth_recuperaciones", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	recuperacionId: bigint("recuperacion_id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "auth_recuperaciones_recuperacion_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	usuarioId: integer("usuario_id").notNull(),
	authVersion: integer("auth_version").notNull(),
	tokenHash: varchar("token_hash", { length: 64 }).notNull(),
	creadoEn: timestamp("creado_en", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	expiraEn: timestamp("expira_en", { withTimezone: true, mode: 'string' }).notNull(),
	usadoEn: timestamp("usado_en", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("ix_auth_recuperaciones_expira").using("btree", sql.raw("expira_en")),
	index("ix_auth_recuperaciones_usuario").using("btree", sql.raw("usuario_id")),
	foreignKey({
			columns: [table.usuarioId],
			foreignColumns: [usuarios.usuarioId],
			name: "auth_recuperaciones_usuario_id_fkey"
		}),
	unique("auth_recuperaciones_token_hash_key").on(table.tokenHash),
	check("ck_auth_recuperaciones_vigencia", sql`expira_en > creado_en`),
]);

export const bitacora = pgTable("bitacora", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	bitacoraId: bigint("bitacora_id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "bitacora_bitacora_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	juntaId: integer("junta_id"),
	usuarioId: integer("usuario_id"),
	accion: varchar({ length: 40 }).notNull(),
	tabla: varchar({ length: 60 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	registroId: bigint("registro_id", { mode: "number" }),
	detalle: jsonb(),
	ipOrigen: varchar("ip_origen", { length: 45 }),
	fecha: timestamp({ withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.juntaId],
			foreignColumns: [juntas.juntaId],
			name: "bitacora_junta_id_fkey"
		}),
	foreignKey({
			columns: [table.usuarioId],
			foreignColumns: [usuarios.usuarioId],
			name: "bitacora_usuario_id_fkey"
		}),
]);
export const vwResumenFinancieroMensual = pgView("vw_resumen_financiero_mensual", {	juntaId: integer("junta_id"),
	mes: date(),
	ingresos: numeric(),
	egresos: numeric(),
	resultadoNeto: numeric("resultado_neto"),
}).as(sql`SELECT junta_id, date_trunc('month'::text, fecha::timestamp with time zone)::date AS mes, sum( CASE WHEN tipo_movimiento::text = 'ingreso'::text THEN monto ELSE 0::numeric END) AS ingresos, sum( CASE WHEN tipo_movimiento::text = 'egreso'::text THEN monto ELSE 0::numeric END) AS egresos, sum( CASE WHEN tipo_movimiento::text = 'ingreso'::text THEN monto ELSE - monto END) AS resultado_neto FROM vw_movimientos_financieros GROUP BY junta_id, (date_trunc('month'::text, fecha::timestamp with time zone)::date)`);

export const vwUsuariosRoles = pgView("vw_usuarios_roles", {	juntaId: integer("junta_id"),
	juntaNombre: varchar("junta_nombre", { length: 150 }),
	usuarioId: integer("usuario_id"),
	usuario: varchar({ length: 50 }),
	nombreCompleto: text("nombre_completo"),
	estadoUsuario: varchar("estado_usuario", { length: 10 }),
	rolId: integer("rol_id"),
	codigoRol: varchar("codigo_rol", { length: 30 }),
	rolNombre: varchar("rol_nombre", { length: 60 }),
	estadoRol: varchar("estado_rol", { length: 10 }),
}).as(sql`SELECT u.junta_id, j.nombre AS junta_nombre, u.usuario_id, u.usuario, concat_ws(' '::text, u.primer_nombre, u.segundo_nombre, u.primer_apellido, u.segundo_apellido) AS nombre_completo, u.estado AS estado_usuario, r.rol_id, r.codigo AS codigo_rol, r.nombre AS rol_nombre, r.estado AS estado_rol FROM usuarios u JOIN juntas j ON j.junta_id = u.junta_id LEFT JOIN usuarios_roles ur ON ur.usuario_id = u.usuario_id LEFT JOIN roles r ON r.rol_id = ur.rol_id AND r.junta_id = u.junta_id`);

export const vwAbonadosMorosos = pgView("vw_abonados_morosos", {	juntaId: integer("junta_id"),
	abonadoId: integer("abonado_id"),
	dni: varchar({ length: 15 }),
	nombreCompleto: text("nombre_completo"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	cargosVencidos: bigint("cargos_vencidos", { mode: "number" }),
	deudaTotal: numeric("deuda_total"),
	vencimientoMasAntiguo: date("vencimiento_mas_antiguo"),
}).as(sql`WITH pagos_validos AS ( SELECT pd.cargo_id, sum(pd.monto_aplicado) AS pagado FROM pago_detalle pd JOIN pagos p ON p.pago_id = pd.pago_id AND p.estado::text = 'registrado'::text GROUP BY pd.cargo_id ), vencidos AS ( SELECT c.conexion_id, c.fecha_vencimiento, c.monto - COALESCE(pv.pagado, 0::numeric) AS saldo FROM cargos c LEFT JOIN pagos_validos pv ON pv.cargo_id = c.cargo_id WHERE c.estado::text <> 'anulado'::text AND c.fecha_vencimiento < CURRENT_DATE AND (c.monto - COALESCE(pv.pagado, 0::numeric)) > 0::numeric ) SELECT a.junta_id, a.abonado_id, a.dni, concat_ws(' '::text, a.primer_nombre, a.segundo_nombre, a.primer_apellido, a.segundo_apellido) AS nombre_completo, count(*) AS cargos_vencidos, sum(v.saldo) AS deuda_total, min(v.fecha_vencimiento) AS vencimiento_mas_antiguo FROM abonados a JOIN conexiones co ON co.abonado_id = a.abonado_id AND co.junta_id = a.junta_id JOIN vencidos v ON v.conexion_id = co.conexion_id GROUP BY a.junta_id, a.abonado_id, a.dni, a.primer_nombre, a.segundo_nombre, a.primer_apellido, a.segundo_apellido`);

export const vwConexionesCandidatasSuspension = pgView("vw_conexiones_candidatas_suspension", {	juntaId: integer("junta_id"),
	conexionId: integer("conexion_id"),
	codigo: varchar({ length: 10 }),
	abonadoId: integer("abonado_id"),
	umbralMeses: smallint("umbral_meses"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	mesesConsecutivos: bigint("meses_consecutivos", { mode: "number" }),
	desdePeriodo: date("desde_periodo"),
	hastaPeriodo: date("hasta_periodo"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	mensualidadesVencidas: bigint("mensualidades_vencidas", { mode: "number" }),
	deudaMensualidades: numeric("deuda_mensualidades"),
}).as(sql`WITH pagos_validos AS ( SELECT pd.cargo_id, sum(pd.monto_aplicado) AS pagado FROM pago_detalle pd JOIN pagos p ON p.pago_id = pd.pago_id AND p.estado::text = 'registrado'::text GROUP BY pd.cargo_id ), pendientes AS ( SELECT c.junta_id, c.conexion_id, date_trunc('month'::text, c.periodo::timestamp with time zone)::date AS periodo, c.monto - COALESCE(pv.pagado, 0::numeric) AS saldo FROM cargos c LEFT JOIN pagos_validos pv ON pv.cargo_id = c.cargo_id WHERE c.tipo::text = 'mensualidad'::text AND c.estado::text <> 'anulado'::text AND c.periodo IS NOT NULL AND c.fecha_vencimiento < CURRENT_DATE AND (c.monto - COALESCE(pv.pagado, 0::numeric)) > 0::numeric ), numerados AS ( SELECT pendientes.junta_id, pendientes.conexion_id, pendientes.periodo, pendientes.saldo, row_number() OVER (PARTITION BY pendientes.conexion_id ORDER BY pendientes.periodo) AS rn FROM pendientes ), grupos AS ( SELECT numerados.junta_id, numerados.conexion_id, numerados.periodo, numerados.saldo, (numerados.periodo - numerados.rn::double precision * '1 mon'::interval)::date AS grupo FROM numerados ), rachas AS ( SELECT grupos.junta_id, grupos.conexion_id, grupos.grupo, count(*) AS meses_consecutivos, min(grupos.periodo) AS desde_periodo, max(grupos.periodo) AS hasta_periodo FROM grupos GROUP BY grupos.junta_id, grupos.conexion_id, grupos.grupo ), mejor_racha AS ( SELECT rachas.junta_id, rachas.conexion_id, rachas.meses_consecutivos, rachas.desde_periodo, rachas.hasta_periodo, row_number() OVER (PARTITION BY rachas.conexion_id ORDER BY rachas.meses_consecutivos DESC, rachas.hasta_periodo DESC) AS orden FROM rachas ), totales AS ( SELECT pendientes.junta_id, pendientes.conexion_id, count(*) AS mensualidades_vencidas, sum(pendientes.saldo) AS deuda_mensualidades FROM pendientes GROUP BY pendientes.junta_id, pendientes.conexion_id ) SELECT co.junta_id, co.conexion_id, co.codigo, co.abonado_id, j.meses_suspension AS umbral_meses, b.meses_consecutivos, b.desde_periodo, b.hasta_periodo, t.mensualidades_vencidas, t.deuda_mensualidades FROM conexiones co JOIN juntas j ON j.junta_id = co.junta_id JOIN mejor_racha b ON b.conexion_id = co.conexion_id AND b.junta_id = co.junta_id AND b.orden = 1 JOIN totales t ON t.conexion_id = co.conexion_id AND t.junta_id = co.junta_id WHERE co.estado::text = 'activa'::text AND b.meses_consecutivos >= j.meses_suspension`);

export const vwRecaudacionPorConcepto = pgView("vw_recaudacion_por_concepto", {	juntaId: integer("junta_id"),
	fechaPago: date("fecha_pago"),
	concepto: varchar({ length: 25 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	aplicaciones: bigint({ mode: "number" }),
	montoRecaudado: numeric("monto_recaudado"),
}).as(sql`SELECT c.junta_id, p.fecha_pago, c.tipo AS concepto, count(*) AS aplicaciones, sum(pd.monto_aplicado) AS monto_recaudado FROM pago_detalle pd JOIN pagos p ON p.pago_id = pd.pago_id AND p.estado::text = 'registrado'::text JOIN cargos c ON c.cargo_id = pd.cargo_id AND c.conexion_id = pd.conexion_id WHERE c.estado::text <> 'anulado'::text GROUP BY c.junta_id, p.fecha_pago, c.tipo`);

export const vwMovimientosFinancieros = pgView("vw_movimientos_financieros", {	juntaId: integer("junta_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	movimientoId: bigint("movimiento_id", { mode: "number" }),
	fecha: date(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	pagoId: bigint("pago_id", { mode: "number" }),
	categoriaId: integer("categoria_id"),
	categoria: varchar({ length: 80 }),
	tipoMovimiento: varchar("tipo_movimiento", { length: 7 }),
	cuentaId: integer("cuenta_id"),
	cuentaAlias: varchar("cuenta_alias", { length: 60 }),
	banco: varchar({ length: 80 }),
	tipoCuenta: varchar("tipo_cuenta", { length: 10 }),
	monto: numeric({ precision: 12, scale:  2 }),
	descripcion: varchar({ length: 250 }),
	comprobanteRef: varchar("comprobante_ref", { length: 60 }),
	usuarioId: integer("usuario_id"),
}).as(sql`SELECT cb.junta_id, m.movimiento_id, m.fecha, m.pago_id, cf.categoria_id, cf.nombre AS categoria, cf.tipo AS tipo_movimiento, cb.cuenta_id, cb.alias AS cuenta_alias, cb.banco, cb.tipo AS tipo_cuenta, m.monto, m.descripcion, m.comprobante_ref, m.usuario_id FROM movimientos m JOIN categorias_financieras cf ON cf.categoria_id = m.categoria_id JOIN cuentas_bancarias cb ON cb.cuenta_id = m.cuenta_id WHERE m.estado::text = 'registrado'::text`);

export const vwGastosPorMesCategoria = pgView("vw_gastos_por_mes_categoria", {	juntaId: integer("junta_id"),
	mes: date(),
	categoriaId: integer("categoria_id"),
	categoria: varchar({ length: 80 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	cantidadMovimientos: bigint("cantidad_movimientos", { mode: "number" }),
	totalEgresos: numeric("total_egresos"),
}).as(sql`SELECT junta_id, date_trunc('month'::text, fecha::timestamp with time zone)::date AS mes, categoria_id, categoria, count(*) AS cantidad_movimientos, sum(monto) AS total_egresos FROM vw_movimientos_financieros WHERE tipo_movimiento::text = 'egreso'::text GROUP BY junta_id, (date_trunc('month'::text, fecha::timestamp with time zone)::date), categoria_id, categoria`);