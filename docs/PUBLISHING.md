# Verified public release handoffs

Web and Desktop owners prepare complete private candidates. The publishing owner executes public releases only after the relevant owner explicitly clears its hold. Green CI alone is not a release handoff. PR103 remains held until Web supplies that handoff.

The existing Windows publisher schedule remains unchanged. `release-plan.json` on private `main` is its release gate. A null Desktop entry (the initial state) or a status other than `ready` publishes nothing. Never set ready merely to test the publisher. No game release is included in this maintenance change.

To release an eligible Desktop batch, the publishing owner records:

- `status`: `ready` only after the explicit complete-batch handoff.
- `milestone`: exact branch milestone, such as `36-6`.
- `run_id` and `commit`: the successful full source/packaged Windows run and exact 40-character source commit.
- `notes_sha256`: SHA-256 of the UTF-8 result of `release_notes()` from that commit's README. This binds all player-facing bullets to the approved batch.
- `handoff`: the private PR/evidence reference recording the owner's clearance and completed source, Windows, package and visual verification.
- `batch_summary`: why this is a meaningful complete batch.
- `not_before`: earliest release time, including timezone. This never overrides verification or cadence.

`last_public_release_at` records the most recent public game release across Web and Desktop. Update it when either platform ships, before authorizing another platform's batch. The publisher also reads current public Desktop releases, so an older ledger cannot hide a newer Desktop release. Routine releases require a new Brisbane calendar day and at least six hours since the latest public release. An urgent exception requires a separately reviewed explicit decision; no environment flag or clock deadline bypasses this gate.

The publisher fetches only the approved run, validates its origin/workflow/commit, checks verified artifacts and embedded fingerprints, reads notes from the verified commit, and rechecks the current handoff and cadence before making its draft public. Revocation leaves a draft private. Draft retries refresh the notes rather than retaining an older draft description.

For Web, retain the exact-note fingerprint checks and deploy a compatible save API before clients. Record the successful live deployment and its time in this shared ledger before preparing another release. Do not merge a held game PR into any auto-deploy branch.

After publication verify the permanent player link, actual package/assets, updater compatibility, and HerbyBot's saved visible notes in the correct channel. Only the Primalbound opt-in role may be pinged once. Let the bot announce automatically; do not manually double-post. Maintenance-only changes do not produce gameplay patch notes.
