-- Current sql file was generated after introspecting the database
-- If you want to run this migration please uncomment this code before executing migrations
/*
CREATE TABLE "calles" (
	"calle_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "calles_calle_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"sector_id" integer NOT NULL,
	"nombre" varchar(80) NOT NULL,
	"estado" varchar(10) DEFAULT 'activo' NOT NULL,
	CONSTRAINT "uq_calles_sector_nombre" UNIQUE("nombre","sector_id"),
	CONSTRAINT "uq_calles_id_sector" UNIQUE("calle_id","sector_id"),
	CONSTRAINT "calles_estado_check" CHECK ((estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "juntas" (
	"junta_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "juntas_junta_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"nombre" varchar(150) NOT NULL,
	"direccion" varchar(250),
	"personeria_juridica" varchar(100),
	"telefono" varchar(20),
	"correo" varchar(120),
	"logo" "bytea",
	"estado" varchar(10) DEFAULT 'activo' NOT NULL,
	"fecha_creacion" timestamp with time zone DEFAULT now() NOT NULL,
	"meses_suspension" smallint DEFAULT 3 NOT NULL,
	"costo_reconexion" numeric(12, 2) DEFAULT '0' NOT NULL,
	"costo_pegue" numeric(12, 2) DEFAULT '0' NOT NULL,
	"multa_inasistencia" numeric(12, 2) DEFAULT '0' NOT NULL,
	"costo_reposicion_talonario" numeric(12, 2) DEFAULT '0' NOT NULL,
	"dia_vencimiento_mes" smallint DEFAULT 15 NOT NULL,
	CONSTRAINT "juntas_costo_pegue_check" CHECK (costo_pegue >= (0)::numeric),
	CONSTRAINT "juntas_costo_reconexion_check" CHECK (costo_reconexion >= (0)::numeric),
	CONSTRAINT "juntas_costo_reposicion_talonario_check" CHECK (costo_reposicion_talonario >= (0)::numeric),
	CONSTRAINT "juntas_dia_vencimiento_mes_check" CHECK ((dia_vencimiento_mes >= 1) AND (dia_vencimiento_mes <= 28)),
	CONSTRAINT "juntas_estado_check" CHECK ((estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[])),
	CONSTRAINT "juntas_meses_suspension_check" CHECK (meses_suspension > 0),
	CONSTRAINT "juntas_multa_inasistencia_check" CHECK (multa_inasistencia >= (0)::numeric)
);
--> statement-breakpoint
CREATE TABLE "sectores" (
	"sector_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sectores_sector_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"junta_id" integer NOT NULL,
	"nombre" varchar(80) NOT NULL,
	"estado" varchar(10) DEFAULT 'activo' NOT NULL,
	CONSTRAINT "uq_sectores_junta_nombre" UNIQUE("junta_id","nombre"),
	CONSTRAINT "uq_sectores_id_junta" UNIQUE("junta_id","sector_id"),
	CONSTRAINT "sectores_estado_check" CHECK ((estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"rol_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "roles_rol_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"junta_id" integer NOT NULL,
	"codigo" varchar(30) NOT NULL,
	"nombre" varchar(60) NOT NULL,
	"descripcion" varchar(200),
	"estado" varchar(10) DEFAULT 'activo' NOT NULL,
	CONSTRAINT "roles_codigo_key" UNIQUE("codigo"),
	CONSTRAINT "uq_roles_id_junta" UNIQUE("junta_id","rol_id"),
	CONSTRAINT "roles_estado_check" CHECK ((estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"usuario_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "usuarios_usuario_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"usuario" varchar(50) NOT NULL,
	"junta_id" integer NOT NULL,
	"correo" varchar(120) NOT NULL,
	"contrasena_hash" varchar(255) NOT NULL,
	"primer_nombre" varchar(150) NOT NULL,
	"segundo_nombre" varchar(150),
	"primer_apellido" varchar(150) NOT NULL,
	"segundo_apellido" varchar(150),
	"estado" varchar(10) DEFAULT 'activo' NOT NULL,
	"debe_cambiar_password" boolean DEFAULT true NOT NULL,
	"ultimo_acceso" timestamp with time zone,
	"fecha_creacion" timestamp with time zone DEFAULT now() NOT NULL,
	"auth_version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "usuarios_usuario_key" UNIQUE("usuario"),
	CONSTRAINT "usuarios_correo_key" UNIQUE("correo"),
	CONSTRAINT "uq_usuarios_id_junta" UNIQUE("junta_id","usuario_id"),
	CONSTRAINT "usuarios_estado_check" CHECK ((estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "usuarios_roles" (
	"usuario_rol_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "usuarios_roles_usuario_rol_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"usuario_id" integer NOT NULL,
	"rol_id" integer NOT NULL,
	"junta_id" integer NOT NULL,
	CONSTRAINT "uq_usuarios_roles" UNIQUE("rol_id","usuario_id")
);
--> statement-breakpoint
CREATE TABLE "tipos_tarifa" (
	"tipo_tarifa_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tipos_tarifa_tipo_tarifa_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"junta_id" integer NOT NULL,
	"codigo" varchar(30) NOT NULL,
	"nombre" varchar(60) NOT NULL,
	"descripcion" varchar(200),
	"estado" varchar(10) DEFAULT 'activo' NOT NULL,
	CONSTRAINT "uq_tipos_tarifa_junta_codigo" UNIQUE("codigo","junta_id"),
	CONSTRAINT "uq_tipos_tarifa_junta_nombre" UNIQUE("junta_id","nombre"),
	CONSTRAINT "uq_tipos_tarifa_id_junta" UNIQUE("junta_id","tipo_tarifa_id"),
	CONSTRAINT "tipos_tarifa_estado_check" CHECK ((estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "tarifas" (
	"tarifa_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tarifas_tarifa_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"tipo_tarifa_id" integer NOT NULL,
	"monto_mensual" numeric(12, 2) NOT NULL,
	"vigente_desde" date NOT NULL,
	"vigente_hasta" date,
	CONSTRAINT "ck_tarifas_vigencia" CHECK ((vigente_hasta IS NULL) OR (vigente_hasta >= vigente_desde)),
	CONSTRAINT "tarifas_monto_mensual_check" CHECK (monto_mensual > (0)::numeric)
);
--> statement-breakpoint
CREATE TABLE "abonados" (
	"abonado_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "abonados_abonado_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"junta_id" integer NOT NULL,
	"tipo_tarifa_id" integer NOT NULL,
	"primer_nombre" varchar(150) NOT NULL,
	"segundo_nombre" varchar(150),
	"primer_apellido" varchar(150) NOT NULL,
	"segundo_apellido" varchar(150),
	"dni" varchar(15) NOT NULL,
	"telefono" varchar(20),
	"correo" varchar(120),
	"estado" varchar(10) DEFAULT 'activo' NOT NULL,
	"fecha_registro" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_abonados_junta_dni" UNIQUE("dni","junta_id"),
	CONSTRAINT "uq_abonados_id_junta" UNIQUE("abonado_id","junta_id"),
	CONSTRAINT "abonados_estado_check" CHECK ((estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "asambleas" (
	"asamblea_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "asambleas_asamblea_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"junta_id" integer NOT NULL,
	"titulo" varchar(150) NOT NULL,
	"tipo" varchar(15) NOT NULL,
	"fecha_hora" timestamp with time zone NOT NULL,
	"lugar" varchar(150),
	"monto_multa" numeric(12, 2) DEFAULT '0' NOT NULL,
	"qr_token" varchar(64) NOT NULL,
	"estado" varchar(12) DEFAULT 'programada' NOT NULL,
	"multas_generadas" boolean DEFAULT false NOT NULL,
	"usuario_id" integer NOT NULL,
	CONSTRAINT "asambleas_qr_token_key" UNIQUE("qr_token"),
	CONSTRAINT "asambleas_asamblea_id_junta_id_key" UNIQUE("asamblea_id","junta_id"),
	CONSTRAINT "asambleas_estado_check" CHECK ((estado)::text = ANY ((ARRAY['programada'::character varying, 'en_curso'::character varying, 'cerrada'::character varying, 'cancelada'::character varying])::text[])),
	CONSTRAINT "asambleas_monto_multa_check" CHECK (monto_multa >= (0)::numeric),
	CONSTRAINT "asambleas_tipo_check" CHECK ((tipo)::text = ANY ((ARRAY['ordinaria'::character varying, 'extraordinaria'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "conexiones" (
	"conexion_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "conexiones_conexion_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"junta_id" integer NOT NULL,
	"sector_id" integer NOT NULL,
	"calle_id" integer NOT NULL,
	"abonado_id" integer NOT NULL,
	"codigo" varchar(10) NOT NULL,
	"direccion" varchar(200) NOT NULL,
	"estado" varchar(15) DEFAULT 'solicitada' NOT NULL,
	"fecha_solicitud" date DEFAULT CURRENT_DATE NOT NULL,
	"fecha_alta" date,
	"requisitos_completos" boolean DEFAULT false NOT NULL,
	"observaciones" varchar(300),
	CONSTRAINT "uq_conexiones_junta_codigo" UNIQUE("codigo","junta_id"),
	CONSTRAINT "uq_conexiones_id_junta" UNIQUE("conexion_id","junta_id"),
	CONSTRAINT "ck_conexiones_fechas" CHECK ((fecha_alta IS NULL) OR (fecha_alta >= fecha_solicitud)),
	CONSTRAINT "conexiones_estado_check" CHECK ((estado)::text = ANY ((ARRAY['solicitada'::character varying, 'activa'::character varying, 'suspendida'::character varying, 'cancelada'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "interrupciones" (
	"interrupcion_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "interrupciones_interrupcion_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"calle_id" integer NOT NULL,
	"motivo" varchar(250) NOT NULL,
	"programada" boolean DEFAULT true NOT NULL,
	"fecha_inicio" timestamp with time zone NOT NULL,
	"fecha_fin" timestamp with time zone,
	"notificada" boolean DEFAULT false NOT NULL,
	"medio_notificacion" varchar(80),
	"usuario_id" integer NOT NULL,
	CONSTRAINT "ck_interrupciones_fechas" CHECK ((fecha_fin IS NULL) OR (fecha_fin > fecha_inicio))
);
--> statement-breakpoint
CREATE TABLE "suspensiones" (
	"suspension_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "suspensiones_suspension_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"conexion_id" integer NOT NULL,
	"fecha_suspension" date DEFAULT CURRENT_DATE NOT NULL,
	"motivo" varchar(200) NOT NULL,
	"meses_adeudados" smallint,
	"fecha_reconexion" date,
	"usuario_id" integer NOT NULL,
	"usuario_reconexion_id" integer,
	"cargo_reconexion_id" bigint,
	CONSTRAINT "ck_suspensiones_fechas" CHECK ((fecha_reconexion IS NULL) OR (fecha_reconexion >= fecha_suspension)),
	CONSTRAINT "suspensiones_meses_adeudados_check" CHECK ((meses_adeudados IS NULL) OR (meses_adeudados >= 0))
);
--> statement-breakpoint
CREATE TABLE "talonarios" (
	"talonario_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "talonarios_talonario_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"conexion_id" integer NOT NULL,
	"anio" smallint NOT NULL,
	"fecha_entrega" date DEFAULT CURRENT_DATE NOT NULL,
	"es_reposicion" boolean DEFAULT false NOT NULL,
	"observaciones" varchar(200),
	CONSTRAINT "talonarios_talonario_id_conexion_id_key" UNIQUE("conexion_id","talonario_id")
);
--> statement-breakpoint
CREATE TABLE "cargos" (
	"cargo_id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "cargos_cargo_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"junta_id" integer NOT NULL,
	"conexion_id" integer NOT NULL,
	"asamblea_id" integer,
	"tipo" varchar(25) NOT NULL,
	"periodo" date,
	"descripcion" varchar(200),
	"monto" numeric(12, 2) NOT NULL,
	"fecha_emision" date DEFAULT CURRENT_DATE NOT NULL,
	"fecha_vencimiento" date NOT NULL,
	"estado" varchar(10) DEFAULT 'pendiente' NOT NULL,
	"usuario_id" integer NOT NULL,
	CONSTRAINT "cargos_cargo_id_conexion_id_key" UNIQUE("cargo_id","conexion_id"),
	CONSTRAINT "cargos_check" CHECK (fecha_vencimiento >= fecha_emision),
	CONSTRAINT "cargos_check1" CHECK (((tipo)::text <> 'mensualidad'::text) OR (periodo IS NOT NULL)),
	CONSTRAINT "cargos_check2" CHECK (((tipo)::text <> 'multa'::text) OR (asamblea_id IS NOT NULL)),
	CONSTRAINT "cargos_estado_check" CHECK ((estado)::text = ANY ((ARRAY['pendiente'::character varying, 'parcial'::character varying, 'pagado'::character varying, 'anulado'::character varying])::text[])),
	CONSTRAINT "cargos_monto_check" CHECK (monto > (0)::numeric),
	CONSTRAINT "cargos_tipo_check" CHECK ((tipo)::text = ANY ((ARRAY['mensualidad'::character varying, 'reconexion'::character varying, 'pegue'::character varying, 'multa'::character varying, 'reposicion_talonario'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "asistencias" (
	"asistencia_id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "asistencias_asistencia_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"junta_id" integer NOT NULL,
	"asamblea_id" integer NOT NULL,
	"conexion_id" integer NOT NULL,
	"estado" varchar(12) NOT NULL,
	"asistente_nombre" varchar(150),
	"metodo" varchar(10) DEFAULT 'manual' NOT NULL,
	"hora_registro" timestamp with time zone DEFAULT now() NOT NULL,
	"motivo_justificacion" varchar(250),
	"usuario_id" integer NOT NULL,
	CONSTRAINT "asistencias_asamblea_id_conexion_id_key" UNIQUE("asamblea_id","conexion_id"),
	CONSTRAINT "asistencias_estado_check" CHECK ((estado)::text = ANY ((ARRAY['presente'::character varying, 'ausente'::character varying, 'justificado'::character varying, 'tarde'::character varying])::text[])),
	CONSTRAINT "asistencias_metodo_check" CHECK ((metodo)::text = ANY ((ARRAY['qr'::character varying, 'manual'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "movimientos" (
	"movimiento_id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "movimientos_movimiento_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"categoria_id" integer NOT NULL,
	"cuenta_id" integer NOT NULL,
	"pago_id" bigint,
	"fecha" date DEFAULT CURRENT_DATE NOT NULL,
	"monto" numeric(12, 2) NOT NULL,
	"descripcion" varchar(250) NOT NULL,
	"comprobante_ref" varchar(60),
	"estado" varchar(10) DEFAULT 'registrado' NOT NULL,
	"usuario_id" integer NOT NULL,
	"fecha_registro" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "movimientos_estado_check" CHECK ((estado)::text = ANY ((ARRAY['registrado'::character varying, 'anulado'::character varying])::text[])),
	CONSTRAINT "movimientos_monto_check" CHECK (monto > (0)::numeric)
);
--> statement-breakpoint
CREATE TABLE "reclamos" (
	"reclamo_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "reclamos_reclamo_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"conexion_id" integer NOT NULL,
	"tipo" varchar(10) NOT NULL,
	"descripcion" varchar(500) NOT NULL,
	"estado" varchar(12) DEFAULT 'abierto' NOT NULL,
	"fecha" timestamp with time zone DEFAULT now() NOT NULL,
	"respuesta" varchar(500),
	"fecha_respuesta" timestamp with time zone,
	"foto" "bytea",
	"usuario_id" integer NOT NULL,
	"respondido_por" integer,
	CONSTRAINT "reclamos_check" CHECK ((fecha_respuesta IS NULL) OR (fecha_respuesta >= fecha)),
	CONSTRAINT "reclamos_estado_check" CHECK ((estado)::text = ANY ((ARRAY['abierto'::character varying, 'en_proceso'::character varying, 'resuelto'::character varying, 'rechazado'::character varying])::text[])),
	CONSTRAINT "reclamos_tipo_check" CHECK ((tipo)::text = ANY ((ARRAY['fuga'::character varying, 'sin_agua'::character varying, 'calidad'::character varying, 'cobro'::character varying, 'otro'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "pagos" (
	"pago_id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "pagos_pago_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"conexion_id" integer NOT NULL,
	"talonario_id" integer,
	"numero_recibo" varchar(30) NOT NULL,
	"fecha_pago" date DEFAULT CURRENT_DATE NOT NULL,
	"total" numeric(12, 2) NOT NULL,
	"metodo" varchar(15) NOT NULL,
	"referencia_comprobante" varchar(60),
	"estado" varchar(10) DEFAULT 'registrado' NOT NULL,
	"descripcion" varchar(200),
	"usuario_id" integer NOT NULL,
	"fecha_registro" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pagos_pago_id_conexion_id_key" UNIQUE("conexion_id","pago_id"),
	CONSTRAINT "pagos_check" CHECK (((metodo)::text = 'efectivo'::text) OR (referencia_comprobante IS NOT NULL)),
	CONSTRAINT "pagos_estado_check" CHECK ((estado)::text = ANY ((ARRAY['registrado'::character varying, 'anulado'::character varying])::text[])),
	CONSTRAINT "pagos_metodo_check" CHECK ((metodo)::text = ANY ((ARRAY['efectivo'::character varying, 'transferencia'::character varying, 'deposito'::character varying, 'cheque'::character varying])::text[])),
	CONSTRAINT "pagos_total_check" CHECK (total > (0)::numeric)
);
--> statement-breakpoint
CREATE TABLE "pago_detalle" (
	"pago_detalle_id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "pago_detalle_pago_detalle_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"pago_id" bigint NOT NULL,
	"cargo_id" bigint NOT NULL,
	"conexion_id" integer NOT NULL,
	"monto_aplicado" numeric(12, 2) NOT NULL,
	CONSTRAINT "pago_detalle_pago_id_cargo_id_key" UNIQUE("cargo_id","pago_id"),
	CONSTRAINT "pago_detalle_monto_aplicado_check" CHECK (monto_aplicado > (0)::numeric)
);
--> statement-breakpoint
CREATE TABLE "cuentas_bancarias" (
	"cuenta_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "cuentas_bancarias_cuenta_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"junta_id" integer NOT NULL,
	"banco" varchar(80),
	"numero_cuenta" varchar(30),
	"tipo" varchar(10) NOT NULL,
	"alias" varchar(60),
	"estado" varchar(10) DEFAULT 'activo' NOT NULL,
	CONSTRAINT "cuentas_bancarias_check" CHECK (((tipo)::text = 'caja'::text) OR ((banco IS NOT NULL) AND (numero_cuenta IS NOT NULL))),
	CONSTRAINT "cuentas_bancarias_estado_check" CHECK ((estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[])),
	CONSTRAINT "cuentas_bancarias_tipo_check" CHECK ((tipo)::text = ANY ((ARRAY['ahorro'::character varying, 'corriente'::character varying, 'caja'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "categorias_financieras" (
	"categoria_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "categorias_financieras_categoria_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"nombre" varchar(80) NOT NULL,
	"tipo" varchar(7) NOT NULL,
	"estado" varchar(10) DEFAULT 'activo' NOT NULL,
	CONSTRAINT "categorias_financieras_nombre_tipo_key" UNIQUE("nombre","tipo"),
	CONSTRAINT "categorias_financieras_estado_check" CHECK ((estado)::text = ANY ((ARRAY['activo'::character varying, 'inactivo'::character varying])::text[])),
	CONSTRAINT "categorias_financieras_tipo_check" CHECK ((tipo)::text = ANY ((ARRAY['ingreso'::character varying, 'egreso'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "saldos_bancarios" (
	"saldo_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "saldos_bancarios_saldo_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"cuenta_id" integer NOT NULL,
	"fecha_corte" date NOT NULL,
	"saldo" numeric(14, 2) NOT NULL,
	"usuario_id" integer NOT NULL,
	CONSTRAINT "saldos_bancarios_cuenta_id_fecha_corte_key" UNIQUE("cuenta_id","fecha_corte")
);
--> statement-breakpoint
CREATE TABLE "mantenimientos" (
	"mantenimiento_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "mantenimientos_mantenimiento_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"junta_id" integer NOT NULL,
	"sector_id" integer,
	"movimiento_id" bigint,
	"titulo" varchar(150) NOT NULL,
	"descripcion" varchar(500),
	"tipo" varchar(10) NOT NULL,
	"fecha_reporte" date DEFAULT CURRENT_DATE NOT NULL,
	"fecha_resolucion" date,
	"estado" varchar(12) DEFAULT 'pendiente' NOT NULL,
	"costo" numeric(12, 2) DEFAULT '0' NOT NULL,
	"responsable" varchar(100),
	"foto" "bytea",
	"usuario_id" integer NOT NULL,
	CONSTRAINT "mantenimientos_check" CHECK ((fecha_resolucion IS NULL) OR (fecha_resolucion >= fecha_reporte)),
	CONSTRAINT "mantenimientos_costo_check" CHECK (costo >= (0)::numeric),
	CONSTRAINT "mantenimientos_estado_check" CHECK ((estado)::text = ANY ((ARRAY['pendiente'::character varying, 'en_proceso'::character varying, 'resuelto'::character varying, 'cancelado'::character varying])::text[])),
	CONSTRAINT "mantenimientos_tipo_check" CHECK ((tipo)::text = ANY ((ARRAY['preventivo'::character varying, 'correctivo'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "auth_refresh_tokens" (
	"refresh_id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "auth_refresh_tokens_refresh_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"sesion_id" uuid NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"expira_en" timestamp with time zone NOT NULL,
	"consumido_en" timestamp with time zone,
	CONSTRAINT "auth_refresh_tokens_token_hash_key" UNIQUE("token_hash"),
	CONSTRAINT "ck_auth_refresh_vigencia" CHECK (expira_en > creado_en)
);
--> statement-breakpoint
CREATE TABLE "auth_sesiones" (
	"sesion_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" integer NOT NULL,
	"auth_version" integer NOT NULL,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"ultimo_uso" timestamp with time zone DEFAULT now() NOT NULL,
	"expira_en" timestamp with time zone NOT NULL,
	"revocada_en" timestamp with time zone,
	CONSTRAINT "ck_auth_sesiones_vigencia" CHECK (expira_en > creada_en)
);
--> statement-breakpoint
CREATE TABLE "auth_recuperaciones" (
	"recuperacion_id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "auth_recuperaciones_recuperacion_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"usuario_id" integer NOT NULL,
	"auth_version" integer NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"expira_en" timestamp with time zone NOT NULL,
	"usado_en" timestamp with time zone,
	CONSTRAINT "auth_recuperaciones_token_hash_key" UNIQUE("token_hash"),
	CONSTRAINT "ck_auth_recuperaciones_vigencia" CHECK (expira_en > creado_en)
);
--> statement-breakpoint
CREATE TABLE "bitacora" (
	"bitacora_id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "bitacora_bitacora_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"junta_id" integer,
	"usuario_id" integer,
	"accion" varchar(40) NOT NULL,
	"tabla" varchar(60),
	"registro_id" bigint,
	"detalle" jsonb,
	"ip_origen" varchar(45),
	"fecha" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "calles" ADD CONSTRAINT "calles_sector_id_fkey" FOREIGN KEY (sector_id) REFERENCES sectores(sector_id);--> statement-breakpoint
ALTER TABLE "sectores" ADD CONSTRAINT "sectores_junta_id_fkey" FOREIGN KEY (junta_id) REFERENCES juntas(junta_id);--> statement-breakpoint
ALTER TABLE "roles" ADD CONSTRAINT "roles_junta_id_fkey" FOREIGN KEY (junta_id) REFERENCES juntas(junta_id);--> statement-breakpoint
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_junta_id_fkey" FOREIGN KEY (junta_id) REFERENCES juntas(junta_id);--> statement-breakpoint
ALTER TABLE "usuarios_roles" ADD CONSTRAINT "fk_usuarios_roles_rol_junta" FOREIGN KEY (rol_id, junta_id) REFERENCES roles(rol_id, junta_id);--> statement-breakpoint
ALTER TABLE "usuarios_roles" ADD CONSTRAINT "fk_usuarios_roles_usuario_junta" FOREIGN KEY (usuario_id, junta_id) REFERENCES usuarios(usuario_id, junta_id);--> statement-breakpoint
ALTER TABLE "tipos_tarifa" ADD CONSTRAINT "tipos_tarifa_junta_id_fkey" FOREIGN KEY (junta_id) REFERENCES juntas(junta_id);--> statement-breakpoint
ALTER TABLE "tarifas" ADD CONSTRAINT "tarifas_tipo_tarifa_id_fkey" FOREIGN KEY (tipo_tarifa_id) REFERENCES tipos_tarifa(tipo_tarifa_id);--> statement-breakpoint
ALTER TABLE "abonados" ADD CONSTRAINT "abonados_junta_id_fkey" FOREIGN KEY (junta_id) REFERENCES juntas(junta_id);--> statement-breakpoint
ALTER TABLE "abonados" ADD CONSTRAINT "fk_abonados_tipo_tarifa" FOREIGN KEY (tipo_tarifa_id, junta_id) REFERENCES tipos_tarifa(tipo_tarifa_id, junta_id);--> statement-breakpoint
ALTER TABLE "asambleas" ADD CONSTRAINT "asambleas_junta_id_fkey" FOREIGN KEY (junta_id) REFERENCES juntas(junta_id);--> statement-breakpoint
ALTER TABLE "asambleas" ADD CONSTRAINT "asambleas_usuario_id_fkey" FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id);--> statement-breakpoint
ALTER TABLE "conexiones" ADD CONSTRAINT "conexiones_junta_id_fkey" FOREIGN KEY (junta_id) REFERENCES juntas(junta_id);--> statement-breakpoint
ALTER TABLE "conexiones" ADD CONSTRAINT "fk_conexiones_abonados" FOREIGN KEY (abonado_id, junta_id) REFERENCES abonados(abonado_id, junta_id);--> statement-breakpoint
ALTER TABLE "conexiones" ADD CONSTRAINT "fk_conexiones_calles" FOREIGN KEY (calle_id, sector_id) REFERENCES calles(calle_id, sector_id);--> statement-breakpoint
ALTER TABLE "conexiones" ADD CONSTRAINT "fk_conexiones_sectores" FOREIGN KEY (sector_id, junta_id) REFERENCES sectores(sector_id, junta_id);--> statement-breakpoint
ALTER TABLE "interrupciones" ADD CONSTRAINT "interrupciones_calle_id_fkey" FOREIGN KEY (calle_id) REFERENCES calles(calle_id);--> statement-breakpoint
ALTER TABLE "interrupciones" ADD CONSTRAINT "interrupciones_usuario_id_fkey" FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id);--> statement-breakpoint
ALTER TABLE "suspensiones" ADD CONSTRAINT "fk_suspensiones_cargo_reconexion" FOREIGN KEY (cargo_reconexion_id, conexion_id) REFERENCES cargos(cargo_id, conexion_id);--> statement-breakpoint
ALTER TABLE "suspensiones" ADD CONSTRAINT "suspensiones_conexion_id_fkey" FOREIGN KEY (conexion_id) REFERENCES conexiones(conexion_id);--> statement-breakpoint
ALTER TABLE "suspensiones" ADD CONSTRAINT "suspensiones_usuario_id_fkey" FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id);--> statement-breakpoint
ALTER TABLE "suspensiones" ADD CONSTRAINT "suspensiones_usuario_reconexion_id_fkey" FOREIGN KEY (usuario_reconexion_id) REFERENCES usuarios(usuario_id);--> statement-breakpoint
ALTER TABLE "talonarios" ADD CONSTRAINT "talonarios_conexion_id_fkey" FOREIGN KEY (conexion_id) REFERENCES conexiones(conexion_id);--> statement-breakpoint
ALTER TABLE "cargos" ADD CONSTRAINT "cargos_junta_id_fkey" FOREIGN KEY (junta_id) REFERENCES juntas(junta_id);--> statement-breakpoint
ALTER TABLE "cargos" ADD CONSTRAINT "cargos_usuario_id_fkey" FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id);--> statement-breakpoint
ALTER TABLE "cargos" ADD CONSTRAINT "fk_cargo_asamblea" FOREIGN KEY (asamblea_id, junta_id) REFERENCES asambleas(asamblea_id, junta_id);--> statement-breakpoint
ALTER TABLE "cargos" ADD CONSTRAINT "fk_cargo_conexion" FOREIGN KEY (conexion_id, junta_id) REFERENCES conexiones(conexion_id, junta_id);--> statement-breakpoint
ALTER TABLE "asistencias" ADD CONSTRAINT "asistencias_junta_id_fkey" FOREIGN KEY (junta_id) REFERENCES juntas(junta_id);--> statement-breakpoint
ALTER TABLE "asistencias" ADD CONSTRAINT "asistencias_usuario_id_fkey" FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id);--> statement-breakpoint
ALTER TABLE "asistencias" ADD CONSTRAINT "fk_asistencia_asamblea" FOREIGN KEY (asamblea_id, junta_id) REFERENCES asambleas(asamblea_id, junta_id);--> statement-breakpoint
ALTER TABLE "asistencias" ADD CONSTRAINT "fk_asistencia_conexion" FOREIGN KEY (conexion_id, junta_id) REFERENCES conexiones(conexion_id, junta_id);--> statement-breakpoint
ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_categoria_id_fkey" FOREIGN KEY (categoria_id) REFERENCES categorias_financieras(categoria_id);--> statement-breakpoint
ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_cuenta_id_fkey" FOREIGN KEY (cuenta_id) REFERENCES cuentas_bancarias(cuenta_id);--> statement-breakpoint
ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_pago_id_fkey" FOREIGN KEY (pago_id) REFERENCES pagos(pago_id);--> statement-breakpoint
ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_usuario_id_fkey" FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id);--> statement-breakpoint
ALTER TABLE "reclamos" ADD CONSTRAINT "reclamos_conexion_id_fkey" FOREIGN KEY (conexion_id) REFERENCES conexiones(conexion_id);--> statement-breakpoint
ALTER TABLE "reclamos" ADD CONSTRAINT "reclamos_respondido_por_fkey" FOREIGN KEY (respondido_por) REFERENCES usuarios(usuario_id);--> statement-breakpoint
ALTER TABLE "reclamos" ADD CONSTRAINT "reclamos_usuario_id_fkey" FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id);--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "fk_pago_talonario" FOREIGN KEY (talonario_id, conexion_id) REFERENCES talonarios(talonario_id, conexion_id);--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_conexion_id_fkey" FOREIGN KEY (conexion_id) REFERENCES conexiones(conexion_id);--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_usuario_id_fkey" FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id);--> statement-breakpoint
ALTER TABLE "pago_detalle" ADD CONSTRAINT "fk_detalle_cargo" FOREIGN KEY (cargo_id, conexion_id) REFERENCES cargos(cargo_id, conexion_id);--> statement-breakpoint
ALTER TABLE "pago_detalle" ADD CONSTRAINT "fk_detalle_pago" FOREIGN KEY (pago_id, conexion_id) REFERENCES pagos(pago_id, conexion_id);--> statement-breakpoint
ALTER TABLE "cuentas_bancarias" ADD CONSTRAINT "cuentas_bancarias_junta_id_fkey" FOREIGN KEY (junta_id) REFERENCES juntas(junta_id);--> statement-breakpoint
ALTER TABLE "saldos_bancarios" ADD CONSTRAINT "saldos_bancarios_cuenta_id_fkey" FOREIGN KEY (cuenta_id) REFERENCES cuentas_bancarias(cuenta_id);--> statement-breakpoint
ALTER TABLE "saldos_bancarios" ADD CONSTRAINT "saldos_bancarios_usuario_id_fkey" FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id);--> statement-breakpoint
ALTER TABLE "mantenimientos" ADD CONSTRAINT "fk_mantenimiento_sector" FOREIGN KEY (sector_id, junta_id) REFERENCES sectores(sector_id, junta_id);--> statement-breakpoint
ALTER TABLE "mantenimientos" ADD CONSTRAINT "mantenimientos_junta_id_fkey" FOREIGN KEY (junta_id) REFERENCES juntas(junta_id);--> statement-breakpoint
ALTER TABLE "mantenimientos" ADD CONSTRAINT "mantenimientos_movimiento_id_fkey" FOREIGN KEY (movimiento_id) REFERENCES movimientos(movimiento_id);--> statement-breakpoint
ALTER TABLE "mantenimientos" ADD CONSTRAINT "mantenimientos_usuario_id_fkey" FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id);--> statement-breakpoint
ALTER TABLE "auth_refresh_tokens" ADD CONSTRAINT "auth_refresh_tokens_sesion_id_fkey" FOREIGN KEY (sesion_id) REFERENCES auth_sesiones(sesion_id) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "auth_sesiones" ADD CONSTRAINT "auth_sesiones_usuario_id_fkey" FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id);--> statement-breakpoint
ALTER TABLE "auth_recuperaciones" ADD CONSTRAINT "auth_recuperaciones_usuario_id_fkey" FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id);--> statement-breakpoint
ALTER TABLE "bitacora" ADD CONSTRAINT "bitacora_junta_id_fkey" FOREIGN KEY (junta_id) REFERENCES juntas(junta_id);--> statement-breakpoint
ALTER TABLE "bitacora" ADD CONSTRAINT "bitacora_usuario_id_fkey" FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id);--> statement-breakpoint
CREATE UNIQUE INDEX ux_usuarios_correo_norm ON public.usuarios USING btree (lower(btrim((correo)::text)));--> statement-breakpoint
CREATE UNIQUE INDEX ux_usuarios_usuario_norm ON public.usuarios USING btree (lower(btrim((usuario)::text)));--> statement-breakpoint
CREATE INDEX ix_usuarios_roles_rol ON public.usuarios_roles USING btree (rol_id);--> statement-breakpoint
CREATE UNIQUE INDEX ux_suspension_abierta ON public.suspensiones USING btree (conexion_id) WHERE (fecha_reconexion IS NULL);--> statement-breakpoint
CREATE UNIQUE INDEX ux_talonario_normal_anio ON public.talonarios USING btree (conexion_id, anio) WHERE (es_reposicion = false);--> statement-breakpoint
CREATE UNIQUE INDEX ux_cargo_mensualidad ON public.cargos USING btree (conexion_id, periodo) WHERE (((tipo)::text = 'mensualidad'::text) AND ((estado)::text <> 'anulado'::text));--> statement-breakpoint
CREATE UNIQUE INDEX ux_cargo_multa ON public.cargos USING btree (conexion_id, asamblea_id) WHERE (((tipo)::text = 'multa'::text) AND ((estado)::text <> 'anulado'::text));--> statement-breakpoint
CREATE UNIQUE INDEX ux_movimiento_pago ON public.movimientos USING btree (pago_id) WHERE (pago_id IS NOT NULL);--> statement-breakpoint
CREATE UNIQUE INDEX ux_pago_recibo_talonario ON public.pagos USING btree (talonario_id, numero_recibo) WHERE (talonario_id IS NOT NULL);--> statement-breakpoint
CREATE UNIQUE INDEX ux_cuenta_junta_banco_numero ON public.cuentas_bancarias USING btree (junta_id, banco, numero_cuenta) WHERE ((banco IS NOT NULL) AND (numero_cuenta IS NOT NULL));--> statement-breakpoint
CREATE INDEX ix_auth_refresh_expira ON public.auth_refresh_tokens USING btree (expira_en);--> statement-breakpoint
CREATE INDEX ix_auth_refresh_sesion ON public.auth_refresh_tokens USING btree (sesion_id);--> statement-breakpoint
CREATE INDEX ix_auth_sesiones_activas ON public.auth_sesiones USING btree (usuario_id) WHERE (revocada_en IS NULL);--> statement-breakpoint
CREATE INDEX ix_auth_sesiones_expira ON public.auth_sesiones USING btree (expira_en);--> statement-breakpoint
CREATE INDEX ix_auth_sesiones_usuario ON public.auth_sesiones USING btree (usuario_id);--> statement-breakpoint
CREATE INDEX ix_auth_recuperaciones_expira ON public.auth_recuperaciones USING btree (expira_en);--> statement-breakpoint
CREATE INDEX ix_auth_recuperaciones_usuario ON public.auth_recuperaciones USING btree (usuario_id);--> statement-breakpoint







CREATE VIEW "public"."vw_usuarios_roles" AS (SELECT u.junta_id, j.nombre AS junta_nombre, u.usuario_id, u.usuario, concat_ws(' '::text, u.primer_nombre, u.segundo_nombre, u.primer_apellido, u.segundo_apellido) AS nombre_completo, u.estado AS estado_usuario, r.rol_id, r.codigo AS codigo_rol, r.nombre AS rol_nombre, r.estado AS estado_rol FROM usuarios u JOIN juntas j ON j.junta_id = u.junta_id LEFT JOIN usuarios_roles ur ON ur.usuario_id = u.usuario_id LEFT JOIN roles r ON r.rol_id = ur.rol_id AND r.junta_id = u.junta_id);--> statement-breakpoint
CREATE VIEW "public"."vw_abonados_morosos" AS (WITH pagos_validos AS ( SELECT pd.cargo_id, sum(pd.monto_aplicado) AS pagado FROM pago_detalle pd JOIN pagos p ON p.pago_id = pd.pago_id AND p.estado::text = 'registrado'::text GROUP BY pd.cargo_id ), vencidos AS ( SELECT c.conexion_id, c.fecha_vencimiento, c.monto - COALESCE(pv.pagado, 0::numeric) AS saldo FROM cargos c LEFT JOIN pagos_validos pv ON pv.cargo_id = c.cargo_id WHERE c.estado::text <> 'anulado'::text AND c.fecha_vencimiento < CURRENT_DATE AND (c.monto - COALESCE(pv.pagado, 0::numeric)) > 0::numeric ) SELECT a.junta_id, a.abonado_id, a.dni, concat_ws(' '::text, a.primer_nombre, a.segundo_nombre, a.primer_apellido, a.segundo_apellido) AS nombre_completo, count(*) AS cargos_vencidos, sum(v.saldo) AS deuda_total, min(v.fecha_vencimiento) AS vencimiento_mas_antiguo FROM abonados a JOIN conexiones co ON co.abonado_id = a.abonado_id AND co.junta_id = a.junta_id JOIN vencidos v ON v.conexion_id = co.conexion_id GROUP BY a.junta_id, a.abonado_id, a.dni, a.primer_nombre, a.segundo_nombre, a.primer_apellido, a.segundo_apellido);--> statement-breakpoint
CREATE VIEW "public"."vw_conexiones_candidatas_suspension" AS (WITH pagos_validos AS ( SELECT pd.cargo_id, sum(pd.monto_aplicado) AS pagado FROM pago_detalle pd JOIN pagos p ON p.pago_id = pd.pago_id AND p.estado::text = 'registrado'::text GROUP BY pd.cargo_id ), pendientes AS ( SELECT c.junta_id, c.conexion_id, date_trunc('month'::text, c.periodo::timestamp with time zone)::date AS periodo, c.monto - COALESCE(pv.pagado, 0::numeric) AS saldo FROM cargos c LEFT JOIN pagos_validos pv ON pv.cargo_id = c.cargo_id WHERE c.tipo::text = 'mensualidad'::text AND c.estado::text <> 'anulado'::text AND c.periodo IS NOT NULL AND c.fecha_vencimiento < CURRENT_DATE AND (c.monto - COALESCE(pv.pagado, 0::numeric)) > 0::numeric ), numerados AS ( SELECT pendientes.junta_id, pendientes.conexion_id, pendientes.periodo, pendientes.saldo, row_number() OVER (PARTITION BY pendientes.conexion_id ORDER BY pendientes.periodo) AS rn FROM pendientes ), grupos AS ( SELECT numerados.junta_id, numerados.conexion_id, numerados.periodo, numerados.saldo, (numerados.periodo - numerados.rn::double precision * '1 mon'::interval)::date AS grupo FROM numerados ), rachas AS ( SELECT grupos.junta_id, grupos.conexion_id, grupos.grupo, count(*) AS meses_consecutivos, min(grupos.periodo) AS desde_periodo, max(grupos.periodo) AS hasta_periodo FROM grupos GROUP BY grupos.junta_id, grupos.conexion_id, grupos.grupo ), mejor_racha AS ( SELECT rachas.junta_id, rachas.conexion_id, rachas.meses_consecutivos, rachas.desde_periodo, rachas.hasta_periodo, row_number() OVER (PARTITION BY rachas.conexion_id ORDER BY rachas.meses_consecutivos DESC, rachas.hasta_periodo DESC) AS orden FROM rachas ), totales AS ( SELECT pendientes.junta_id, pendientes.conexion_id, count(*) AS mensualidades_vencidas, sum(pendientes.saldo) AS deuda_mensualidades FROM pendientes GROUP BY pendientes.junta_id, pendientes.conexion_id ) SELECT co.junta_id, co.conexion_id, co.codigo, co.abonado_id, j.meses_suspension AS umbral_meses, b.meses_consecutivos, b.desde_periodo, b.hasta_periodo, t.mensualidades_vencidas, t.deuda_mensualidades FROM conexiones co JOIN juntas j ON j.junta_id = co.junta_id JOIN mejor_racha b ON b.conexion_id = co.conexion_id AND b.junta_id = co.junta_id AND b.orden = 1 JOIN totales t ON t.conexion_id = co.conexion_id AND t.junta_id = co.junta_id WHERE co.estado::text = 'activa'::text AND b.meses_consecutivos >= j.meses_suspension);--> statement-breakpoint
CREATE VIEW "public"."vw_recaudacion_por_concepto" AS (SELECT c.junta_id, p.fecha_pago, c.tipo AS concepto, count(*) AS aplicaciones, sum(pd.monto_aplicado) AS monto_recaudado FROM pago_detalle pd JOIN pagos p ON p.pago_id = pd.pago_id AND p.estado::text = 'registrado'::text JOIN cargos c ON c.cargo_id = pd.cargo_id AND c.conexion_id = pd.conexion_id WHERE c.estado::text <> 'anulado'::text GROUP BY c.junta_id, p.fecha_pago, c.tipo);--> statement-breakpoint
CREATE VIEW "public"."vw_movimientos_financieros" AS (SELECT cb.junta_id, m.movimiento_id, m.fecha, m.pago_id, cf.categoria_id, cf.nombre AS categoria, cf.tipo AS tipo_movimiento, cb.cuenta_id, cb.alias AS cuenta_alias, cb.banco, cb.tipo AS tipo_cuenta, m.monto, m.descripcion, m.comprobante_ref, m.usuario_id FROM movimientos m JOIN categorias_financieras cf ON cf.categoria_id = m.categoria_id JOIN cuentas_bancarias cb ON cb.cuenta_id = m.cuenta_id WHERE m.estado::text = 'registrado'::text);--> statement-breakpoint
CREATE VIEW "public"."vw_resumen_financiero_mensual" AS (SELECT junta_id, date_trunc('month'::text, fecha::timestamp with time zone)::date AS mes, sum( CASE WHEN tipo_movimiento::text = 'ingreso'::text THEN monto ELSE 0::numeric END) AS ingresos, sum( CASE WHEN tipo_movimiento::text = 'egreso'::text THEN monto ELSE 0::numeric END) AS egresos, sum( CASE WHEN tipo_movimiento::text = 'ingreso'::text THEN monto ELSE - monto END) AS resultado_neto FROM vw_movimientos_financieros GROUP BY junta_id, (date_trunc('month'::text, fecha::timestamp with time zone)::date));--> statement-breakpoint
CREATE VIEW "public"."vw_gastos_por_mes_categoria" AS (SELECT junta_id, date_trunc('month'::text, fecha::timestamp with time zone)::date AS mes, categoria_id, categoria, count(*) AS cantidad_movimientos, sum(monto) AS total_egresos FROM vw_movimientos_financieros WHERE tipo_movimiento::text = 'egreso'::text GROUP BY junta_id, (date_trunc('month'::text, fecha::timestamp with time zone)::date), categoria_id, categoria);
*/
