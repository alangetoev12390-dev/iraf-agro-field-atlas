// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { changeEmployee, listEmployees, type SqlClient, type SqlDatabase } from "../security/postgres-auth.server";
import { SESSION_COOKIE } from "../security/session.server";
const issuer = "https://identity.example.invalid";
const actor = "00000000-0000-4000-8000-000000000001";
const target = "00000000-0000-4000-8000-000000000002";
const req = new Request("https://app.example.invalid/", { headers: { cookie: SESSION_COOKIE + "=" + "A".repeat(43) } });
const makeDb = (actorRole = "owner", targetRole = "employee", failAudit = false) => {
  const now = Date.now();
  const query = vi.fn(async (sql: string, params: readonly unknown[]) => {
    if (sql.includes("FROM iraf_auth.sessions WHERE digest")) return { rows: [{ issuer, subject: "demo", issuedAt: now - 1000, lastSeenAt: now - 1000, expiresAt: now + 60_000, revoked: false, mfaVerified: true }] };
    if (sql.includes("WHERE issuer=$1 AND subject=$2")) return { rows: [{ issuer, subject: "demo", userId: actor, companyId: "iraf-agro", role: actorRole, active: true }] };
    if (sql.includes("AND user_id=$2 FOR UPDATE")) return { rows: [{ userId: target, displayName: "Demo employee", role: targetRole, active: true }] };
    if (sql.startsWith("UPDATE iraf_auth.memberships")) return { rows: [{ userId: target, displayName: "Demo employee", role: params[2], active: params[3] }] };
    if (sql.startsWith("INSERT") && failAudit) throw new Error("audit unavailable");
    return { rows: [] };
  });
  const tx = { query } as unknown as SqlClient;
  const db: SqlDatabase = { query: tx.query, transaction: async (work) => work(tx) };
  return { db, query };
};
describe("employee management boundary (mock SQL, not database integration)", () => {
  it("blocks non-owners from listing or changing staff", async () => {
    const { db, query } = makeDb("chief_accountant");
    expect(await listEmployees(req, db, issuer)).toEqual({ ok: false, status: 403 });
    expect(await changeEmployee(req, db, issuer, target, { kind: "active", active: false })).toEqual({ ok: false, status: 403 });
    expect(query.mock.calls.some(([sql]) => sql.startsWith("UPDATE"))).toBe(false);
  });
  it("blocks modification of an owner or self", async () => {
    const { db } = makeDb("owner", "owner");
    expect(await changeEmployee(req, db, issuer, target, { kind: "active", active: false })).toEqual({ ok: false, status: 403 });
    expect(await changeEmployee(req, db, issuer, actor, { kind: "active", active: false })).toEqual({ ok: false, status: 403 });
  });
  it("rejects invalid user identifiers before storage", async () => {
    const { db, query } = makeDb();
    expect(await changeEmployee(req, db, issuer, "bad", { kind: "active", active: false })).toEqual({ ok: false, status: 400 });
    expect(query).not.toHaveBeenCalled();
  });
  it("updates staff, revokes sessions and records the audit", async () => {
    const { db, query } = makeDb();
    const result = await changeEmployee(req, db, issuer, target, { kind: "active", active: false });
    expect(result).toMatchObject({ ok: true, data: { userId: target, active: false } });
    expect(query.mock.calls.some(([sql, params]) => sql.startsWith("UPDATE iraf_auth.sessions") && params.includes(target))).toBe(true);
    expect(query.mock.calls.some(([sql, params]) => sql.startsWith("INSERT INTO iraf_auth.access_audit") && params.includes("access_disabled"))).toBe(true);
  });
  it("fails closed when audit fails (real adapter must roll back the transaction)", async () => {
    const { db } = makeDb("owner", "employee", true);
    expect(await changeEmployee(req, db, issuer, target, { kind: "active", active: false })).toEqual({ ok: false, status: 503 });
  });
});
