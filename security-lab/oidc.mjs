// Local integration adapter, not connected to the published app.
import { createHash, randomBytes } from "node:crypto";
const random = () => randomBytes(32).toString("base64url");
const digest = (value) => createHash("sha256").update(value).digest("hex");
const valid = (value) => typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
export const LAB_ISSUER = "http://localhost:18080/realms/iraf-lab";
export const LAB_CALLBACK = "https://localhost:18443/auth/callback";

// Single-process lab only: no raw token storage, bounded and expiring transactions.
export function createLoginTransactions({ now = Date.now, capacity = 1000 } = {}) {
  const records = new Map();
  return {
    begin(browserBinding) {
      if (!valid(browserBinding)) throw new Error("Missing browser binding");
      const time = now();
      for (const [key, record] of records) if (record.expiresAt <= time) records.delete(key);
      if (records.size >= capacity) throw new Error("Login capacity exceeded");
      const state = random(), nonce = random(), verifier = random();
      records.set(digest(state), { nonce, verifier, binding: digest(browserBinding), expiresAt: time + 300000 });
      return { state, nonce, verifier };
    },
    consume(state, browserBinding) {
      if (!valid(state) || !valid(browserBinding)) return null;
      const key = digest(state), record = records.get(key);
      if (!record || record.binding !== digest(browserBinding)) return null;
      records.delete(key);
      if (record.expiresAt <= now()) return null;
      return { nonce: record.nonce, verifier: record.verifier };
    }
  };
}

// Adapter uses official openid-client v6, not handwritten token verification.
// HTTP is allowed exclusively for this hard-coded localhost test issuer.
export async function createKeycloakLabClient(oidc, transactions = createLoginTransactions()) {
  const config = await oidc.discovery(new URL(LAB_ISSUER), "iraf-lab", undefined, oidc.None(), {
    execute: [oidc.allowInsecureRequests, oidc.enableNonRepudiationChecks]
  });
  if (config.serverMetadata().issuer !== LAB_ISSUER) throw new Error("Unexpected issuer");
  return {
    async start(browserBinding) {
      const { state, nonce, verifier } = transactions.begin(browserBinding);
      const challenge = await oidc.calculatePKCECodeChallenge(verifier);
      return oidc.buildAuthorizationUrl(config, {
        redirect_uri: LAB_CALLBACK, scope: "openid", response_type: "code",
        state, nonce, code_challenge: challenge, code_challenge_method: "S256"
      });
    },
    async finish(callbackUrl, browserBinding) {
      const url = new URL(callbackUrl);
      if (url.origin + url.pathname !== LAB_CALLBACK || url.hash || url.username || url.password ||
          url.searchParams.getAll("state").length !== 1 || url.searchParams.getAll("code").length !== 1 ||
          url.searchParams.has("error")) throw new Error("Invalid callback");
      const state = url.searchParams.get("state");
      const tx = transactions.consume(state, browserBinding);
      if (!tx) throw new Error("Invalid or expired login transaction");
      const tokens = await oidc.authorizationCodeGrant(config, url, {
        expectedState: state, expectedNonce: tx.nonce, pkceCodeVerifier: tx.verifier, idTokenExpected: true
      });
      const claims = tokens.claims();
      if (!claims || claims.iss !== LAB_ISSUER || typeof claims.sub !== "string" || !claims.sub)
        throw new Error("Invalid identity");
      // MFA is intentionally false until the realm's verified ACR/flow mapping is tested.
      // No role, membership, or session is created by this callback.
      return { issuer: claims.iss, subject: claims.sub, mfaVerified: false };
    }
  };
}
export const newBrowserBinding = random;
