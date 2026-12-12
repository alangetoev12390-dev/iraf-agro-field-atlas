// Server-only PostgreSQL adapter. A real driver/pool must implement these interfaces.
// No DB endpoint or credentials are included. Never expose these functions as raw RPCs.
import { COMPANY, roles, type Role } from "./policy";
import { resolvePrincipal, type AuthStore, type Membership, type StoredSession } from "./session.server";

export interface SqlClient {
  query<Row>(sql: string, params: readonly unknown[]): Promise<{ rows: Row[] }>;
}
export interface SqlDatabase extends SqlClient {
  // Must run on one connection, commit only on success and roll back on any exception.
  transaction<T>(work: (tx: SqlClient) => Promise<T>): Promise<T>;
}
type SessionRow = Omit<StoredSession, "issuedAt" | "lastSeenAt" | "expiresAt"> & {
  issuedAt: string | number; lastSeenAt: string | number; expiresAt: string | number;
};
export class PostgresAuthStore implements AuthStore {
  constructor(private readonly db: SqlClient, private readonly lock = false) {}
  async findSession(digest: string): Promise<StoredSession | null> {
    const { rows } = await this.db.query<SessionRow>(
      `SELECT issuer, subject, floor(extract(epoch FROM issued_at)*1000) AS "issuedAt",
        floor(extract(epoch FROM last_seen_at)*1000) AS "lastSeenAt", floor(extract(epoch FROM expires_at)*1000) AS "expiresAt",
        revoked, mfa_verified AS "mfaVerified" FROM iraf_auth.sessions WHERE digest=$1` +
        (this.lock ? " FOR UPDATE" : ""), [digest]);
    const s = rows[0];
    return s ? { ...s, issuedAt: Number(s.issuedAt), lastSeenAt: Number(s.lastSeenAt), expiresAt: Number(s.expiresAt) } : null;
  }
  async findMembership(issuer: string, subject: string): Promise<Membership | null> {
    const { rows } = await this.db.query<Membership>(
      `SELECT issuer, subject, user_id AS "userId", company_id AS "companyId", role, active
       FROM iraf_auth.memberships WHERE issuer=$1 AND subject=$2 AND company_id=$3` +
       (this.lock ? " FOR UPDATE" : ""), [issuer, subject, COMPANY]);
    return rows[0] ?? null;
  }
}
export type Employee = { userId: string; displayName: string; role: Role; active: boolean };
type AdminResult<T> = { ok: true; data: T } | { ok: false; status: 400 | 401 | 403 | 404 | 503 };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const staffRoles = roles.filter((r) => r !== "owner");
const employeeColumns = 'user_id AS "userId", display_name AS "displayName", role, active';

// Caller must additionally enforce same-origin/CSRF, recent MFA for sensitive changes,
// request limits and trusted HTTPS before exposing any of these functions as endpoints.
export async function listEmployees(request: Request, db: SqlDatabase, issuer: string): Promise<AdminResult<Employee[]>> {
  try {
    return await db.transaction(async (tx): Promise<AdminResult<Employee[]>> => {
      const auth = await resolvePrincipal(request, new PostgresAuthStore(tx, true), issuer);
      if (!auth.ok) return auth;
      if (auth.principal.role !== "owner") return { ok: false, status: 403 };
      const { rows } = await tx.query<Employee>(
        `SELECT ${employeeColumns} FROM iraf_auth.memberships WHERE company_id=$1 ORDER BY display_name,user_id LIMIT 500`, [COMPANY]);
      return { ok: true, data: rows };
    });
  } catch { return { ok: false, status: 503 }; }
}

export type StaffChange = { kind: "role"; role: Exclude<Role, "owner"> } | { kind: "active"; active: boolean };
export async function changeEmployee(request: Request, db: SqlDatabase, issuer: string,
  targetId: string, change: StaffChange): Promise<AdminResult<Employee>> {
  if (typeof targetId !== "string" || !uuid.test(targetId) || !change ||
      !((change.kind === "role" && staffRoles.some((r) => r === change.role)) ||
        (change.kind === "active" && typeof change.active === "boolean"))) return { ok: false, status: 400 };
  try {
    return await db.transaction(async (tx): Promise<AdminResult<Employee>> => {
      const auth = await resolvePrincipal(request, new PostgresAuthStore(tx, true), issuer);
      if (!auth.ok) return auth;
      if (auth.principal.role !== "owner" || auth.principal.userId.toLowerCase() === targetId.toLowerCase()) {
        return { ok: false, status: 403 };
      }
      const { rows } = await tx.query<Employee>(
        `SELECT ${employeeColumns} FROM iraf_auth.memberships WHERE company_id=$1 AND user_id=$2 FOR UPDATE`, [COMPANY,targetId]);
      const target = rows[0];
      if (!target) return { ok: false, status: 404 };
      if (target.role === "owner") return { ok: false, status: 403 };
      const nextRole = change.kind === "role" ? change.role : target.role;
      const nextActive = change.kind === "active" ? change.active : target.active;
      if (nextRole === target.role && nextActive === target.active) return { ok: true, data: target };
      const updated = await tx.query<Employee>(
        `UPDATE iraf_auth.memberships SET role=$3,active=$4,updated_at=now()
          WHERE company_id=$1 AND user_id=$2 RETURNING ${employeeColumns}`, [COMPANY,targetId,nextRole,nextActive]);
      if (updated.rows.length !== 1) throw new Error("Membership update failed");
      await tx.query(
        `UPDATE iraf_auth.sessions SET revoked=true WHERE (issuer,subject) IN
          (SELECT issuer,subject FROM iraf_auth.memberships WHERE company_id=$1 AND user_id=$2) AND revoked=false`, [COMPANY,targetId]);
      const action = change.kind === "role" ? "role_changed" : nextActive ? "access_enabled" : "access_disabled";
      await tx.query(
        `INSERT INTO iraf_auth.access_audit(actor_id,target_id,action,previous_role,new_role,previous_active,new_active)
          VALUES ($1,$2,$3,$4,$5,$6,$7)`, [auth.principal.userId,targetId,action,target.role,nextRole,target.active,nextActive]);
      return { ok: true, data: updated.rows[0] };
    });
  } catch { return { ok: false, status: 503 }; }
}
