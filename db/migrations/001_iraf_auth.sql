-- Proposed PostgreSQL migration. Apply only to an isolated test database after review.
BEGIN;
CREATE SCHEMA iraf_auth;
REVOKE ALL ON SCHEMA iraf_auth FROM PUBLIC;
CREATE TABLE iraf_auth.memberships (
  user_id uuid PRIMARY KEY,
  company_id text NOT NULL DEFAULT 'iraf-agro' CHECK (company_id = 'iraf-agro'),
  issuer text NOT NULL CHECK (length(issuer) > 0),
  subject text NOT NULL CHECK (length(subject) > 0),
  display_name text NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 120),
  role text NOT NULL CHECK (role IN ('owner','chief_accountant','document_clerk','assistant','employee')),
  active boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (issuer, subject)
);
CREATE TABLE iraf_auth.sessions (
  digest text PRIMARY KEY CHECK (digest ~ '^[a-f0-9]{64}$'),
  issuer text NOT NULL,
  subject text NOT NULL,
  issued_at timestamptz NOT NULL,
  last_seen_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  revoked boolean NOT NULL DEFAULT false,
  mfa_verified boolean NOT NULL DEFAULT false,
  FOREIGN KEY (issuer, subject) REFERENCES iraf_auth.memberships(issuer, subject),
  CHECK (issued_at <= last_seen_at AND last_seen_at < expires_at),
  CHECK (expires_at <= issued_at + interval '8 hours')
);
CREATE INDEX sessions_identity_idx ON iraf_auth.sessions(issuer, subject);
CREATE INDEX sessions_expiry_idx ON iraf_auth.sessions(expires_at);
CREATE TABLE iraf_auth.access_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid NOT NULL REFERENCES iraf_auth.memberships(user_id),
  target_id uuid NOT NULL REFERENCES iraf_auth.memberships(user_id),
  action text NOT NULL CHECK (action IN ('role_changed','access_disabled','access_enabled')),
  previous_role text NOT NULL,
  new_role text NOT NULL,
  previous_active boolean NOT NULL,
  new_active boolean NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON ALL TABLES IN SCHEMA iraf_auth FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA iraf_auth FROM PUBLIC;
-- The migration owner must differ from the application role.
-- Provision explicit server-only privileges outside this migration, with audit INSERT but no UPDATE/DELETE.
-- No users or sessions are seeded. No credentials are included.
COMMIT;
