// No user creation, token issuance, or business-data access.
import * as oidc from "openid-client";
import { createKeycloakLabClient, newBrowserBinding, LAB_ISSUER } from "./oidc.mjs";
const client = await createKeycloakLabClient(oidc);
const url = await client.start(newBrowserBinding());
if (url.origin !== new URL(LAB_ISSUER).origin || url.searchParams.get("code_challenge_method") !== "S256")
  throw new Error("Unexpected authorization URL");
console.log("Local OIDC discovery and authorization URL: OK");
