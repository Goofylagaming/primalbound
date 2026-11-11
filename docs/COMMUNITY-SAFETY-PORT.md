# Community safety port (candidate)

Selective port of useful PR 151 concepts into the live CommunityService, not a merge or replacement of that alternative implementation.

## Player-facing changes

- Report listed packs or your own pack. Moderators can restrict a pack without deleting its membership, lodge, treasury or earned records. Restricted packs disappear from discovery/rankings and cannot start new activity; departure, cancellation and already-committed run completion remain available.
- Reports preserve the name/text visible at report time. Reporting changed content reopens the queue item and retains earlier evidence. Repeating the same content report is rejected.
- Independently opt in to invitations with a private profile. A separate invitation code reveals no public profile. Disabling invitations revokes the code and clears pending invitations. Existing public profiles retain invitation behavior until explicitly changed.
- Dissolving a pack requires its exact current name as well as the current revision and owner permission. Active shared-run safeguards remain in force.

## Compatibility and privacy

Additive JSON records in the existing community tables only. No schema replacement, account changes, membership migration, solo save writes, Season Zero launch or live-player test mutations. Existing public share links remain separate from invitation codes, and privacy still revokes old public links. New report evidence stays moderator-only. Restricting packs does not discard approved dungeon settlement or rewards.

Species and Journey badge selections and standalone profile pages are deliberately excluded from this first safety batch. PR 151 remains unmerged.

## Verification

Local verification: 210 server tests passed; 76 focused community/shared-dungeon tests passed; 4 UI contract tests passed. Vite compilation, bundle budget and notes fingerprint passed. Full local Web run passed 1710 cases with two asset-dependent failures because this source-only checkout lacks binary Floot artwork. Browser acceptance could not start because Chromium socket creation was denied in this environment, including the supported escalation attempt. New acceptance cases are committed for complete-repository CI. Independent review identified and fixed invitation-history revocation and stale moderator-review races. Verify exact remote-commit CI before release; this candidate is not deployed.
