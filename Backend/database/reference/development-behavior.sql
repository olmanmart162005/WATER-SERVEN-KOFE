-- Referencia introspectada en development; solo se ejecuta en fixtures locales.
CREATE OR REPLACE FUNCTION public.fn_usuarios_auth_version()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF NEW.contrasena_hash       IS DISTINCT FROM OLD.contrasena_hash
    OR NEW.estado                IS DISTINCT FROM OLD.estado
    OR NEW.debe_cambiar_password IS DISTINCT FROM OLD.debe_cambiar_password THEN
        NEW.auth_version := OLD.auth_version + 1;
    END IF;
    RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.fn_usuarios_roles_auth_version()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF TG_OP IN ('INSERT', 'UPDATE')
       AND EXISTS (SELECT 1 FROM roles WHERE rol_id = NEW.rol_id AND codigo = 'superadmin') THEN
        UPDATE usuarios SET auth_version = auth_version + 1 WHERE usuario_id = NEW.usuario_id;
    END IF;
    IF TG_OP IN ('DELETE', 'UPDATE')
       AND EXISTS (SELECT 1 FROM roles WHERE rol_id = OLD.rol_id AND codigo = 'superadmin') THEN
        UPDATE usuarios SET auth_version = auth_version + 1 WHERE usuario_id = OLD.usuario_id;
    END IF;
    RETURN NULL;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.fn_usuarios_roles_set_junta()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF NEW.junta_id IS NULL THEN
        SELECT junta_id INTO NEW.junta_id FROM usuarios WHERE usuario_id = NEW.usuario_id;
    END IF;
    RETURN NEW;
END;
$function$
;

CREATE OR REPLACE PROCEDURE public.sp_admin_restaurar_password(IN p_usuario_id integer, IN p_hash_temporal character varying)
 LANGUAGE plpgsql
AS $procedure$
BEGIN
    UPDATE usuarios
    SET contrasena_hash       = p_hash_temporal,
        debe_cambiar_password = true
    WHERE usuario_id = p_usuario_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No existe el usuario indicado.'
            USING ERRCODE = 'P0001';
    END IF;
END;
$procedure$
;

CREATE OR REPLACE PROCEDURE public.sp_usuario_cambiar_password(IN p_usuario_id integer, IN p_nuevo_hash character varying)
 LANGUAGE plpgsql
AS $procedure$
BEGIN
    UPDATE usuarios
    SET contrasena_hash       = p_nuevo_hash,
        debe_cambiar_password = false
    WHERE usuario_id = p_usuario_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No existe el usuario indicado.'
            USING ERRCODE = 'P0001';
    END IF;
END;
$procedure$
;
CREATE TRIGGER trg_usuarios_auth_version BEFORE UPDATE ON usuarios FOR EACH ROW EXECUTE FUNCTION fn_usuarios_auth_version();
CREATE TRIGGER trg_usuarios_roles_auth_version AFTER INSERT OR DELETE OR UPDATE ON usuarios_roles FOR EACH ROW EXECUTE FUNCTION fn_usuarios_roles_auth_version();
CREATE TRIGGER trg_usuarios_roles_set_junta BEFORE INSERT ON usuarios_roles FOR EACH ROW EXECUTE FUNCTION fn_usuarios_roles_set_junta();
ALTER TABLE public.tarifas ADD CONSTRAINT ex_tarifas_sin_traslape EXCLUDE USING gist (tipo_tarifa_id WITH =, daterange(vigente_desde, vigente_hasta, '[]'::text) WITH &&);