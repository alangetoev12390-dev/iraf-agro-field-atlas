<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep task edits in component state only; reloading restores demo tasks and never writes to storage or a service.
- Use dnd-kit sensors on a dedicated task handle for dragging; keep the rest of each card scrollable on touch screens.


## Codex consolidation branch — owner-approved development scope

On integration/codex-consolidation only, follow docs/CODEX-HANDOFF.md. Preserve the existing Lovable prototype and its demo-only task behavior; build the unified system in an isolated integration module and test environment. The existing README describes the original demo, not the entire new integration scope. Keycloak/PostgreSQL and synthetic multi-company test architecture are permitted on this branch; actual business data and live integrations remain prohibited.

- Never push to main, rewrite history, merge, publish, deploy, buy credits or services, or modify existing cloud records/documents.
- Do not weaken the existing fail-closed auth gate. Keep company permissions, storage, credentials and financial records separate. A shared owner dashboard is not shared employee access.
- Use synthetic fixtures only, with no actual cadastral coordinates, financial figures, employee identities, source documents, secrets or live tokens in Git or test output.
- Before changing code, inventory reachable sources and identify unavailable originals; do not fabricate or claim imported projects that cannot be inspected.
- Run available tests and document exact commands, environment, results and blockers. Mock tests are not real integration tests. Keep changes reviewable and do not auto-merge.
