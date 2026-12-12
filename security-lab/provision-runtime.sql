-- Run manually using the migration account in iraf_lab only. No seed data.
\set ON_ERROR_STOP on
\getenv runtime_password LAB_RUNTIME_DB_PASSWORD
BEGIN;
CREATE ROLE iraf_lab_runtime LOGIN PASSWORD :'runtime_password' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT CONNECT ON DATABASE iraf_lab TO iraf_lab_runtime;
GRANT USAGE ON SCHEMA iraf_auth, iraf_work TO iraf_lab_runtime;
GRANT SELECT ON iraf_auth.memberships, iraf_auth.sessions, iraf_work.tasks TO iraf_lab_runtime;
GRANT INSERT ON iraf_auth.sessions, iraf_work.tasks, iraf_work.task_audit TO iraf_lab_runtime;
-- Row locking requires UPDATE on at least one column; only non-authority metadata permitted.
GRANT UPDATE (updated_at) ON iraf_auth.memberships TO iraf_lab_runtime;
GRANT UPDATE (last_seen_at, revoked) ON iraf_auth.sessions TO iraf_lab_runtime;
GRANT UPDATE (status,version,updated_at) ON iraf_work.tasks TO iraf_lab_runtime;
GRANT USAGE ON SEQUENCE iraf_work.task_audit_id_seq TO iraf_lab_runtime;
-- No membership role/active/identity updates, audit reads/deletes, DDL or general deletes.
COMMIT;
