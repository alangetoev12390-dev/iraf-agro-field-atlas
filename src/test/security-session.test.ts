// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { authorizeOperation, resolvePrincipal, SESSION_COOKIE, type AuthStore, type StoredSession, type Membership } from "../security/session.server";
import { COMPANY } from "../security/policy";

const now = 1_800_000_000_000;
const issuer = "https://identity.example.invalid";
const token = "A".repeat(43); // synthetic, never a real session credential
const session: StoredSession = { issuer, subject: "demo-sub", issuedAt: now - 1000, lastSeenAt: now - 1000,
  expiresAt: now + 60_000, revoked: false, mfaVerified: true };
const member: Membership = { issuer, subject: session.subject, companyId: COMPANY,
  userId: "demo-user", role: "employee", active: true };
const store = (s: StoredSession | null = session, m: Membership | null = member): AuthStore => ({
  findSession: vi.fn(async () => s),
  findMembership: vi.fn(async () => m),
});
const request = (cookie = SESSION_COOKIE + "=" + token) => new Request("https://app.example.invalid/", {
  headers: { cookie, "x-user-role": "owner", "x-company-id": "other-company" },
});
const own = { companyId: COMPANY, assigneeId: member.userId };
const other = { companyId: COMPANY, assigneeId: "other-demo-user" };

describe("server session boundary", () => {
  it("denies missing, malformed or duplicate cookies without querying storage", async () => {
    const db = store();
    for (const cookie of ["", SESSION_COOKIE + "=bad", SESSION_COOKIE + "=" + token + "; " + SESSION_COOKIE + "=" + token]) {
      expect(await resolvePrincipal(request(cookie), db, issuer, now)).toEqual({ ok: false, status: 401 });
    }
    expect(db.findSession).not.toHaveBeenCalled();
  });
  it("passes only a hashed token to storage and ignores forged identity headers", async () => {
    const db = store();
    const auth = await resolvePrincipal(request(), db, issuer, now);
    expect(auth).toEqual({ ok: true, principal: { userId: member.userId, companyId: COMPANY, role: "employee", active: true } });
    expect(db.findSession).toHaveBeenCalledWith(expect.stringMatching(/^[a-f0-9]{64}$/));
    expect(db.findSession).not.toHaveBeenCalledWith(token);
  });
  it("rejects absent, revoked, expired, overlong, idle, future and wrong-issuer sessions", async () => {
    for (const s of [null, { ...session, revoked: true }, { ...session, expiresAt: now },
      { ...session, expiresAt: now + 9 * 3600_000 },
      { ...session, issuedAt: now - 31 * 60_000, lastSeenAt: now - 30 * 60_000 },
      { ...session, lastSeenAt: now + 1000 }, { ...session, issuer: "https://wrong.invalid" }]) {
      expect(await resolvePrincipal(request(), store(s), issuer, now)).toEqual({ ok: false, status: 401 });
    }
  });
  it("rejects removed, inactive, wrong-company or mismatched memberships", async () => {
    for (const m of [null, { ...member, active: false }, { ...member, companyId: "other-company" },
      { ...member, subject: "different-sub" }, { ...member, issuer: "https://wrong.invalid" }]) {
      expect(await resolvePrincipal(request(), store(session, m), issuer, now)).toEqual({ ok: false, status: 403 });
    }
  });
  it("requires MFA for owner and chief accountant", async () => {
    for (const role of ["owner", "chief_accountant"] as const) {
      expect(await resolvePrincipal(request(), store({ ...session, mfaVerified: false }, { ...member, role }), issuer, now))
        .toEqual({ ok: false, status: 403 });
      expect((await resolvePrincipal(request(), store(session, { ...member, role }), issuer, now)).ok).toBe(true);
    }
  });
  it("checks company and assigned tasks per operation", async () => {
    expect((await authorizeOperation(request(), store(), issuer, "tasks.status", own, now)).ok).toBe(true);
    for (const resource of [other, { ...own, companyId: "other-company" }]) {
      expect(await authorizeOperation(request(), store(), issuer, "tasks.status", resource, now)).toEqual({ ok: false, status: 403 });
    }
    expect(await authorizeOperation(request(), store(), issuer, "finance.read", own, now)).toEqual({ ok: false, status: 403 });
  });
  it("denies access on missing configuration or storage failure", async () => {
    expect(await resolvePrincipal(request(), store(), "", now)).toEqual({ ok: false, status: 503 });
    const db = store();
    db.findSession = async () => { throw new Error("storage unavailable"); };
    expect(await resolvePrincipal(request(), db, issuer, now)).toEqual({ ok: false, status: 503 });
  });
  it("reads membership on every request so revocation takes effect", async () => {
    const db = store();
    expect((await resolvePrincipal(request(), db, issuer, now)).ok).toBe(true);
    db.findMembership = async () => ({ ...member, active: false });
    expect(await resolvePrincipal(request(), db, issuer, now)).toEqual({ ok: false, status: 403 });
  });
});
