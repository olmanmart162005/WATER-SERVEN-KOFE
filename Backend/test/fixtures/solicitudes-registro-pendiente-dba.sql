-- pendiente de aplicación por el DBA; no es parte del snapshot
-- Propuesta del plan aprobado; ejecutar exclusivamente en bases desechables de pruebas.
CREATE TABLE public.solicitudes_registro_junta (
  solicitud_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  junta_nombre varchar(150) NOT NULL CHECK (length(btrim(junta_nombre)) > 0),
  junta_direccion varchar(250), junta_telefono varchar(20), junta_correo varchar(120),
  primer_nombre varchar(150) NOT NULL CHECK (length(btrim(primer_nombre)) > 0), segundo_nombre varchar(150),
  primer_apellido varchar(150) NOT NULL CHECK (length(btrim(primer_apellido)) > 0), segundo_apellido varchar(150),
  correo varchar(120) NOT NULL CHECK (length(btrim(correo)) > 0),
  estado varchar(10) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','aprobada','rechazada')),
  fecha_solicitud timestamptz NOT NULL DEFAULT now(), ip_solicitud inet,
  resuelto_por integer REFERENCES public.usuarios(usuario_id), resuelto_en timestamptz,
  motivo_rechazo varchar(200), junta_id integer REFERENCES public.juntas(junta_id),
  CHECK (estado <> 'aprobada' OR (junta_id IS NOT NULL AND resuelto_por IS NOT NULL AND resuelto_en IS NOT NULL)),
  CHECK (estado <> 'rechazada' OR (motivo_rechazo IS NOT NULL AND length(btrim(motivo_rechazo)) > 0))
);
CREATE UNIQUE INDEX ux_solicitud_registro_correo_pendiente ON public.solicitudes_registro_junta (lower(correo)) WHERE estado='pendiente';
