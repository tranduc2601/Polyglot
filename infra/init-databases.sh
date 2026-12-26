#!/bin/sh
set -eu
psql --username "$POSTGRES_USER" --dbname postgres \
  --set=identity_password="${IDENTITY_DB_PASSWORD:-$POSTGRES_PASSWORD}" \
  --set=learning_password="${LEARNING_DB_PASSWORD:-$POSTGRES_PASSWORD}" \
  --set=community_password="${COMMUNITY_DB_PASSWORD:-$POSTGRES_PASSWORD}" \
  --set=tutor_password="${TUTOR_DB_PASSWORD:-$POSTGRES_PASSWORD}" \
  --set=ON_ERROR_STOP=1 <<'SQL'
CREATE ROLE identity LOGIN PASSWORD :'identity_password';
CREATE ROLE learning LOGIN PASSWORD :'learning_password';
CREATE ROLE community LOGIN PASSWORD :'community_password';
CREATE ROLE tutor LOGIN PASSWORD :'tutor_password';
CREATE DATABASE identity OWNER identity;
CREATE DATABASE learning OWNER learning;
CREATE DATABASE community OWNER community;
CREATE DATABASE tutor OWNER tutor;
CREATE DATABASE polyglot_test OWNER postgres;
REVOKE ALL ON DATABASE identity FROM PUBLIC;
REVOKE ALL ON DATABASE learning FROM PUBLIC;
REVOKE ALL ON DATABASE community FROM PUBLIC;
REVOKE ALL ON DATABASE tutor FROM PUBLIC;
REVOKE ALL ON DATABASE polyglot_test FROM PUBLIC;
ALTER ROLE identity SET statement_timeout = '10s';
ALTER ROLE identity SET lock_timeout = '5s';
ALTER ROLE identity SET idle_in_transaction_session_timeout = '15s';
ALTER ROLE learning SET statement_timeout = '10s';
ALTER ROLE learning SET lock_timeout = '5s';
ALTER ROLE learning SET idle_in_transaction_session_timeout = '15s';
ALTER ROLE community SET statement_timeout = '10s';
ALTER ROLE community SET lock_timeout = '5s';
ALTER ROLE community SET idle_in_transaction_session_timeout = '15s';
ALTER ROLE tutor SET statement_timeout = '10s';
ALTER ROLE tutor SET lock_timeout = '5s';
ALTER ROLE tutor SET idle_in_transaction_session_timeout = '15s';
SQL
