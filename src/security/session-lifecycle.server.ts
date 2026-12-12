// Server-only lifecycle primitives. Identity MUST come from a verified OIDC callback.
import { COMPANY, roles } from "./policy";
import { SESSION_COOKIE, tokenFromCookie, digestToken, resolvePrincipal } from "./session.server";
import { PostgresAuthStore, type SqlDatabase } from "./postgres-auth.server";

const MAX_AGE = 8 * 60 * 60;
const cookieAttrs = "; Path=/; Secure; HttpOnly; SameSite=Lax";
export const clearSessionCookie = () => SESSION_COOKIE + "=" + cookieAttrs + "; Max-Age=0";
export function sameOriginPost(request: Request, trustedOrigin: string): boolean {
  try {
    const origin = new URL(trustedOrigin);
    return origin.protocol === "https:" && trustedOrigin === origin.origin &&
      new URL(request.url).origin === trustedOrigin && request.method === "POST" &&
      request.headers.get("origin") === trustedOrigin;
  } catch { return false; }
}
export function newSessionToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
type VerifiedIdentity = { issuer: string; subject: string; mfaVerified: boolean };
type LifecycleResult = { ok: true; cookie: string } | { ok: false; status: 401 | 403 | 503 };

// Not a public RPC: caller must verify OIDC state, nonce, PKCE, signature and MFA first.
// Rotate the previous application session on the same browser after successful login.
export async function issueSession(request: Request, db: SqlDatabase, issuer: string, identity: VerifiedIdentity): Promise<LifecycleResult> {
  if (!issuer || identity.issuer !== issuer || !identity.subject) return { ok:false, status:401 };
  try {
    const previous = tokenFromCookie(request);
    const oldDigest = previous ? await digestToken(previous) : null;
    const token = newSessionToken(), digest = await digestToken(token);
    return await db.transaction(async (tx): Promise<LifecycleResult> => {
      // Lock old session first (same ordering as resolvePrincipal), then membership.
      if (oldDigest) await tx.query("SELECT digest FROM iraf_auth.sessions WHERE digest=$1 FOR UPDATE", [oldDigest]);
      const m = await new PostgresAuthStore(tx, true).findMembership(issuer, identity.subject);
      if (!m || m.issuer !== issuer || m.subject !== identity.subject || m.companyId !== COMPANY ||
          !m.active || !roles.includes(m.role) || !m.userId ||
          ((m.role === "owner" || m.role === "chief_accountant") && identity.mfaVerified !== true))
        return { ok:false, status:403 };
      if (oldDigest) await tx.query("UPDATE iraf_auth.sessions SET revoked=true WHERE digest=$1", [oldDigest]);
      await tx.query(`INSERT INTO iraf_auth.sessions(digest,issuer,subject,issued_at,last_seen_at,expires_at,mfa_verified)
        VALUES ($1,$2,$3,statement_timestamp(),statement_timestamp(),statement_timestamp()+interval '8 hours',$4)`,
        [digest,issuer,identity.subject,identity.mfaVerified === true]);
      return { ok:true, cookie:SESSION_COOKIE+"="+token+cookieAttrs+"; Max-Age="+MAX_AGE };
    });
  } catch { return {ok:false,status:503}; }
}

export async function revokeSession(request: Request, db: SqlDatabase, origin: string): Promise<LifecycleResult> {
  if (!sameOriginPost(request, origin)) return {ok:false,status:403};
  try {
    const token = tokenFromCookie(request);
    if (token) await db.query("UPDATE iraf_auth.sessions SET revoked=true WHERE digest=$1", [await digestToken(token)]);
    return {ok:true,cookie:clearSessionCookie()};
  } catch { return {ok:false,status:503}; }
}

// Refresh idle time only after validation, without extending absolute expiry.
export async function touchSession(request: Request, db: SqlDatabase, issuer: string) {
  try {
    return await db.transaction(async (tx) => {
      const auth = await resolvePrincipal(request,new PostgresAuthStore(tx,true),issuer);
      if (!auth.ok) return auth;
      const token = tokenFromCookie(request);
      if (!token) return {ok:false,status:401} as const;
      const result = await tx.query(`UPDATE iraf_auth.sessions SET last_seen_at=statement_timestamp()
        WHERE digest=$1 AND revoked=false AND expires_at>statement_timestamp()
        AND last_seen_at>statement_timestamp()-interval '30 minutes'
        AND last_seen_at<=statement_timestamp() RETURNING digest`,[await digestToken(token)]);
      return result.rows.length===1 ? auth : {ok:false,status:401} as const;
    });
  } catch { return {ok:false,status:503} as const; }
}
