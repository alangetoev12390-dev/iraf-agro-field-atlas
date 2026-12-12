-- Isolated Iraf Agro task storage; apply only after migration 001.
BEGIN;
CREATE SCHEMA iraf_work;
REVOKE ALL ON SCHEMA iraf_work FROM PUBLIC;
CREATE TABLE iraf_work.tasks (
  id uuid PRIMARY KEY,
  company_id text NOT NULL DEFAULT 'iraf-agro' CHECK (company_id='iraf-agro'),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 300),
  status text NOT NULL CHECK (status IN ('Новое','В работе','Ожидает','На проверке','Выполнено')),
  priority text NOT NULL CHECK (priority IN ('Высокий','Средний','Низкий')),
  due date NOT NULL CHECK (due BETWEEN DATE '1900-01-01' AND DATE '9999-12-31'),
  assignee_id uuid NOT NULL REFERENCES iraf_auth.memberships(user_id),
  created_by uuid NOT NULL REFERENCES iraf_auth.memberships(user_id),
  version integer NOT NULL DEFAULT 1 CHECK (version>0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tasks_assignee_due_idx ON iraf_work.tasks(company_id,assignee_id,due,id);
CREATE INDEX tasks_due_idx ON iraf_work.tasks(company_id,due,id);
CREATE TABLE iraf_work.task_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  task_id uuid NOT NULL REFERENCES iraf_work.tasks(id),
  actor_id uuid NOT NULL REFERENCES iraf_auth.memberships(user_id),
  event text NOT NULL CHECK (event IN ('created','status_changed')),
  old_status text,
  new_status text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON ALL TABLES IN SCHEMA iraf_work FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA iraf_work FROM PUBLIC;
-- Provision separate least-privilege app role outside migration. Audit is append-only.
-- No seed rows or real employee identifiers.
COMMIT;
