#!/bin/sh
set -eu
psql --username "$POSTGRES_USER" --dbname postgres --set=domain_password="$POSTGRES_PASSWORD" --set=ON_ERROR_STOP=1 <<'SQL'
CREATE ROLE identity LOGIN PASSWORD :'domain_password';
CREATE ROLE learning LOGIN PASSWORD :'domain_password';
CREATE ROLE community LOGIN PASSWORD :'domain_password';
CREATE ROLE tutor LOGIN PASSWORD :'domain_password';
CREATE DATABASE identity OWNER identity;
CREATE DATABASE learning OWNER learning;
CREATE DATABASE community OWNER community;
CREATE DATABASE tutor OWNER tutor;
CREATE DATABASE polyglot_test OWNER postgres;
SQL
