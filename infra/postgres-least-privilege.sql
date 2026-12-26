-- Polyglot Platform — Least-Privilege PostgreSQL 18 Role Blueprint
-- Separates schema migration roles (<svc>_migrator) from runtime application roles (<svc>_app)
-- so compromised app connections cannot DROP TABLE, ALTER SCHEMA, or escalate privileges.
-- Apply per database after `init-databases.sh` using strong passwords from your secrets manager:
--   psql -v svc=identity -v app_pass='...' -v migrator_pass='...' -f infra/postgres-least-privilege.sql

\set ON_ERROR_STOP on

SELECT set_config('polyglot.svc', :'svc', false);
SELECT set_config('polyglot.app_pass', :'app_pass', false);
SELECT set_config('polyglot.migrator_pass', :'migrator_pass', false);

DO $$
DECLARE
  v_svc text := current_setting('polyglot.svc');
  v_app_pass text := current_setting('polyglot.app_pass');
  v_migrator_pass text := current_setting('polyglot.migrator_pass');
  v_app_role text;
  v_migrator_role text;
BEGIN
  IF v_svc NOT IN ('identity', 'learning', 'community', 'tutor') THEN
    RAISE EXCEPTION 'Unsupported service name: %', v_svc;
  END IF;
  IF length(v_app_pass) < 16 OR length(v_migrator_pass) < 16 THEN
    RAISE EXCEPTION 'Role passwords must be at least 16 characters';
  END IF;

  v_app_role := v_svc || '_app';
  v_migrator_role := v_svc || '_migrator';

  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'polyglot_migrator') THEN
    CREATE ROLE polyglot_migrator NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'polyglot_app') THEN
    CREATE ROLE polyglot_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = v_migrator_role) THEN
    EXECUTE format('CREATE ROLE %I LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE INHERIT', v_migrator_role, v_migrator_pass);
  ELSE
    EXECUTE format('ALTER ROLE %I WITH LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE INHERIT', v_migrator_role, v_migrator_pass);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = v_app_role) THEN
    EXECUTE format('CREATE ROLE %I LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE INHERIT', v_app_role, v_app_pass);
  ELSE
    EXECUTE format('ALTER ROLE %I WITH LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE INHERIT', v_app_role, v_app_pass);
  END IF;

  EXECUTE format('GRANT polyglot_migrator TO %I', v_migrator_role);
  EXECUTE format('GRANT polyglot_app TO %I', v_app_role);
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO %I, %I', current_database(), v_migrator_role, v_app_role);
  EXECUTE format('REVOKE CREATE ON SCHEMA public FROM %I', v_app_role);
  EXECUTE format('GRANT USAGE ON SCHEMA public TO %I', v_app_role);
  EXECUTE format('GRANT USAGE, CREATE ON SCHEMA public TO %I', v_migrator_role);
  EXECUTE format('ALTER ROLE %I SET statement_timeout = ''10s''', v_app_role);
  EXECUTE format('ALTER ROLE %I SET lock_timeout = ''5s''', v_app_role);
  EXECUTE format('ALTER ROLE %I SET idle_in_transaction_session_timeout = ''15s''', v_app_role);
  EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO polyglot_app', v_migrator_role);
  EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO polyglot_app', v_migrator_role);
END
$$;

REVOKE ALL ON SCHEMA public FROM PUBLIC;
REVOKE CREATE ON SCHEMA public FROM polyglot_app;
GRANT USAGE ON SCHEMA public TO polyglot_app;
GRANT USAGE, CREATE ON SCHEMA public TO polyglot_migrator;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO polyglot_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO polyglot_app;

ALTER DEFAULT PRIVILEGES FOR ROLE polyglot_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO polyglot_app;
ALTER DEFAULT PRIVILEGES FOR ROLE polyglot_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO polyglot_app;
