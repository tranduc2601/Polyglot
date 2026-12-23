-- Polyglot Platform — Least-Privilege PostgreSQL 18 Role Blueprint
-- Separates schema migration roles (<svc>_migrator) from runtime application roles (<svc>_app)
-- so compromised app connections cannot DROP TABLE, ALTER SCHEMA, or escalate privileges.
-- Apply per database after `init-databases.sh` using strong passwords from your secrets manager:
--   psql -v svc=identity -v app_pass='...' -v migrator_pass='...' -f infra/postgres-least-privilege.sql

\set ON_ERROR_STOP on

-- Example role provisioning pattern (substitute :svc = identity | learning | community | tutor):
-- 1. Migration admin role (used ONLY by pre-deploy migration runs, never by runtime containers)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'polyglot_migrator') THEN
    CREATE ROLE polyglot_migrator NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'polyglot_app') THEN
    CREATE ROLE polyglot_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
  END IF;
END
$$;

-- Tighten public schema so untrusted runtime roles cannot create arbitrary DDL objects
REVOKE ALL ON SCHEMA public FROM PUBLIC;
REVOKE CREATE ON SCHEMA public FROM polyglot_app;
GRANT USAGE ON SCHEMA public TO polyglot_app;
GRANT USAGE, CREATE ON SCHEMA public TO polyglot_migrator;

-- Grant strictly DML permissions (never DDL/TRUNCATE/TRIGGER) to runtime role
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO polyglot_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO polyglot_app;

-- Automatically propagate least-privilege DML grants for tables created by migrator role
ALTER DEFAULT PRIVILEGES FOR ROLE polyglot_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO polyglot_app;
ALTER DEFAULT PRIVILEGES FOR ROLE polyglot_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO polyglot_app;
