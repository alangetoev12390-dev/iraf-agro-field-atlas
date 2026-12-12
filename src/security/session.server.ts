// Server-only authorization boundary. Never import into browser code.
// This module does not issue sessions or authenticate passwords; production remains closed.
import { actions, canAccess, COMPANY, roles, type Action, type Principal, type Resource, type Role } from "./policy";

export const SESSION_COOKIE = "__Host-iraf-session";
const MAX_SESSION_MS = 8 * 60 * 60 * 1000;
const MAX_IDLE_MS = 30 * 60 * 1000;

export type StoredSession = {
  issuer: string;
  subject: string;
  issuedAt: number;
  lastSeenAt: number;
  expiresAt: number;
  revoked: boolean;
  mfaVerified: boolean;
};
export type Membership = {
  issuer: string;
  subject: string;
  userId: string;
  companyId: string;
  role: Role;
  active: boolean;
};
// Implementations must use trusted server-side storage and an OIDC-verified login.
// Session keys are SHA-256 digests of random 256-bit opaque tokens, not raw tokens.
export interface AuthStore {
  findSession(digest: string): Promise<StoredSession | null>;
  findMembership(issuer: string, subject: string): Promise<Membership | null>;
}
export type AuthResult =
  | { ok: true; principal: Principal }
  | { ok: false; status: 401 | 403 | 503 };

export function tokenFromCookie(request: Request): string | null {
  const parts = (request.headers.get("cookie") ?? "").split(";");
  const values = parts.map((part) => part.trim()).filter((part) => part.startsWith(SESSION_COOKIE + "="));
  if (values.length !== 1) return null;
  const value = values[0].slice(SESSION_COOKIE.length + 1);
  // Canonical unpadded base64url encoding of 32 random bytes.
  return /^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/.test(value) ? value : null;
}
export async function digestToken(token: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
function validSession(s: StoredSession, issuer: string, now: number): boolean {
  return s.issuer === issuer && issuer.length > 0 && typeof s.subject === "string" &&
    s.subject.length > 0 && s.revoked === false &&
    [s.issuedAt, s.lastSeenAt, s.expiresAt, now].every(Number.isSafeInteger) &&
    s.issuedAt <= s.lastSeenAt && s.lastSeenAt <= now && now < s.expiresAt &&
    s.expiresAt - s.issuedAt <= MAX_SESSION_MS && now - s.issuedAt < MAX_SESSION_MS &&
    now - s.lastSeenAt < MAX_IDLE_MS;
}

export async function resolvePrincipal(
  request: Request, store: AuthStore, trustedIssuer: string, now?: number,
): Promise<AuthResult> {
  if (!trustedIssuer) return { ok: false, status: 503 };
  const token = tokenFromCookie(request);
  if (!token) return { ok: false, status: 401 };
  try {
    const session = await store.findSession(await digestToken(token));
    if (!session || !validSession(session, trustedIssuer, now ?? Date.now())) return { ok: false, status: 401 };
    const member = await store.findMembership(session.issuer, session.subject);
    if (!member || member.issuer !== session.issuer || member.subject !== session.subject ||
      member.active !== true || member.companyId !== COMPANY ||
      typeof member.userId !== "string" || !member.userId || !roles.includes(member.role)) {
      return { ok: false, status: 403 };
    }
    // A membership lock may have delayed the request beyond expiry.
    if (!validSession(session, trustedIssuer, now ?? Date.now())) return { ok: false, status: 401 };
    if ((member.role === "owner" || member.role === "chief_accountant") && session.mfaVerified !== true) {
      return { ok: false, status: 403 };
    }
    return { ok: true, principal: { userId: member.userId, companyId: member.companyId, role: member.role, active: true } };
  } catch {
    // Never allow access when the identity store is unavailable.
    return { ok: false, status: 503 };
  }
}

// Resource ownership must come from the database, never from request headers/body.
// Call per operation, not just once when rendering the page.
export async function authorizeOperation(
  request: Request, store: AuthStore, trustedIssuer: string, action: Action,
  resource: Resource, now?: number,
): Promise<AuthResult> {
  const auth = await resolvePrincipal(request, store, trustedIssuer, now);
  if (!auth.ok) return auth;
  if (!actions.includes(action) || !canAccess(auth.principal, action, resource)) {
    return { ok: false, status: 403 };
  }
  return auth;
}
