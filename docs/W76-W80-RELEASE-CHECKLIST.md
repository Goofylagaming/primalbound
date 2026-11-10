# W76–W80 controlled release checklist

Release preparation, not evidence that production has changed.

1. Review the consolidated candidate containing the W71–W75 dependencies and W76–W80 implementation. Avoid separate noisy deployments of intermediate draft PRs.
2. Preserve the existing account database and its verified off-site backup; include the additive community tables in the same backup/restore scope.
3. Verify moderator IDs belong to the intended existing Primalbound accounts. Enable community only with that moderation responsibility; never infer account IDs from display names.
4. Deploy the compatible game and account server together. Solo format remains 33; do not pair the W70 server with a newer format-33 client before the compatible rollout.
5. Use isolated release-verification accounts for privacy, invitations/roles, co-op settlement, objectives, blocking/reporting and moderator restoration. Do not overwrite real player saves as a test.
6. Verify the release commit, all 25 ordered notes, the exact gameplay manifest and public entrypoints. Publish the matching full player guide while preserving earlier chapters and history.
7. Verify the saved HerbyBot opt-in announcement instead of manually duplicating it.
8. Keep Season Zero unscheduled unless its start is separately approved. On rollback disable community through its flag; retain format-33 readers, community tables and valid earned records.

No new paid service is required by this implementation. Rankings are deliberately bounded for an initial community, not an unlimited global competitive ladder. Independent security/load certification is not claimed by automated tests.
