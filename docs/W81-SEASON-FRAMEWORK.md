# W81 candidate: versioned Season Zero lifecycle

Private candidate, not a launch announcement. W80 remains the live community baseline.

## Scope
- Adds `PRIMALBOUND_SEASON_CONFIG`: JSON with exactly `version: 1`, `id: "season-zero"`, canonical UTC `startsAt` and `endsAt` timestamps.
- Retains the existing 28-day pilot and format-33 save ledger. Arbitrary seasons and repeat enrollment require a later explicit save migration and are not supported.
- Existing `PRIMALBOUND_SEASON_ZERO_START` remains compatible. If both settings exist their start must agree; malformed/conflicting input prevents startup before database access or listening.
- Both settings empty means unscheduled. This change does not configure dates or launch Season Zero.
- GET `/api/exploration/season` (also under configured `/web` base) reports version, server time, unscheduled/scheduled/active/closed state, enrollment availability, and close-out policy. No account/admin data or write endpoint.
- Legacy `/api/exploration/calendar` response remains unchanged and shares the same startup configuration snapshot.

## Save and close-out contract
Start/end are immutable after enrollment starts. Do not move or remove a configured season after players enroll: saves bind to the original start and cannot re-enroll. Retain closed configuration. Schema versioning is not permission to reschedule a running season.

Enrollment closes at the exact end timestamp. Previously started eligible expeditions may finish afterwards. Earned reward claims remain available, including after save export/restore; duplicate claims remain rejected. No reset of campaign, balances, roster, community, or season records is performed. No automated database cleanup or schedule mutation is introduced.

## Verification and release gate
Focused parser, state boundary, legacy equivalence, mounted HTTP and invalid-startup tests, plus post-close reward restore regression. Full Web/server tests must pass and exact-head GitHub browser/PostgreSQL acceptance must pass before release. Preserve existing Goofy moderator resolution and production-like community test configuration.

W82–W90 remain separate unfinished roadmap increments. W81 currently covers a safely bounded Season Zero framework, not a multi-season system. No hosting, Steam, paid service or season scheduling action is included.
