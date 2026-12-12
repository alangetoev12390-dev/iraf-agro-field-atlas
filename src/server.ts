import { accessNotConfigured } from "./security/access-gate";

// Phase 1: deny every request until verified server-side authentication exists.
export default {
  async fetch(_request: Request, _env: unknown, _ctx: unknown) {
    return accessNotConfigured();
  },
};
