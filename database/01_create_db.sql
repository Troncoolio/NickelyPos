-- =====================================================================
--  Nickely POS - Paso 1: usuario y base de datos
--  Ejecutar UNA vez como superusuario "postgres":
--     psql -U postgres -f 01_create_db.sql
--  Es seguro volver a ejecutarlo: no duplica nada.
-- =====================================================================

-- Usuario de la aplicación (debe coincidir con application.properties)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'nickely') THEN
        CREATE ROLE nickely LOGIN PASSWORD 'nickely123';
    END IF;
END
$$;

-- CREATE DATABASE no admite IF NOT EXISTS; \gexec lo ejecuta solo si falta.
SELECT 'CREATE DATABASE nickely_db OWNER nickely'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'nickely_db')\gexec
