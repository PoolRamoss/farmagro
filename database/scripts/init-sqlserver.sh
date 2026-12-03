#!/bin/sh
# Loads the SQL Server schema and sample data (recreates FARMAGRO_SA).
set -eu
: "${SQL_ADMIN_PASSWORD:?SQL_ADMIN_PASSWORD is required}"
SQLCMD=/opt/mssql-tools18/bin/sqlcmd
HOST="${SQL_HOST:-sqlserver}"
echo "SQL Server: loading farmagro_sqlserver.sql into ${HOST}..."
"$SQLCMD" -S "$HOST" -U "${SQL_ADMIN_USER:-sa}" -P "$SQL_ADMIN_PASSWORD" -C -b -i /seed/farmagro_sqlserver.sql
echo "SQL Server: done."
