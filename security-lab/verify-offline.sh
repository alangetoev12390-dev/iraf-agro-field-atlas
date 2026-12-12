#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "$(node -p 'process.versions.node')" != "22.16.0" ]]; then echo "Use tested Node 22.16.0" >&2; exit 1; fi
if [[ -f node_modules/typescript/bin/tsc ]]; then compiler=(node node_modules/typescript/bin/tsc); else compiler=(tsc); fi
[[ "$("${compiler[@]}" --version)" == "Version 5.8.3" ]] || { echo "Use TypeScript 5.8.3" >&2; exit 1; }
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
"${compiler[@]}" --strict --target es2022 --module commonjs --rootDir src --outDir "$dir/build" src/lib/finance-summary.ts src/lib/grain-balance.ts src/security/lab-gateway.server.ts src/security/sql-pool.server.ts src/security/integration-plan.server.ts
cat security-lab/lifecycle-check.cjs security-lab/api-extra.cjs security-lab/gateway-extra.cjs security-lab/audit-extra.cjs > "$dir/check.cjs"
node --test "$dir/check.cjs"
node --experimental-strip-types --test security-lab/check.test.mjs
node --test security-lab/https-check.mjs
