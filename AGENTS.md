# Primalbound development instructions

## Release cadence

- Build and test continuously, but batch routine changes into larger updates.
- Default to one routine public release per day. Leave at least six hours between routine releases; do not publish small changes every few minutes.
- Keep unfinished and completed candidate work on private development branches until the next release batch is ready. Merging into an auto-deploy branch is a release action and must respect this cadence.
- Release only a meaningful, fully verified batch with accurate combined patch notes. A clock deadline never justifies publishing unfinished or unverified work.
- An urgent fix for a serious live problem, or an explicit user request to release sooner, may override the routine interval. Ordinary polish is included in the next batch.
- Keep automatic deployment and HerbyBot announcements working when a verified batch is finally released. Do not create duplicate scheduled releases or announcements.

## Patch notes are part of every update

The user has explicitly assigned patch-note writing to the development agent. Whenever you implement a desktop or web update, write and review its patch notes yourself as part of the same work. Do not ask the user to supply notes or leave this as a manual follow-up.

- Read the actual diff, feature changes, fixes and verification results. Describe only changes included in the exact release being built. Use clear player-facing language, concise bullets, and as many bullets as the changes need. Do not impose a three-bullet limit, invent features, repeat unrelated old notes, or announce planned/queued work as delivered.
- Desktop: maintain the current milestone section at the top of README.md, headed `# Primalbound World M<number>`, before committing and running full source and packaged Windows verification. The publisher reads this section from the verified build commit. Include relevant gameplay, balance, fixes, controls and save compatibility changes. Any later code or note changes require a fresh verified build; never attach claims about unverified changes to an older binary.
- Web: update `web/update-notes.json` with a specific title and the actual changes. Build the web assets, review the notes, then run `node scripts/release-info.mjs --stamp` from `web/` to bind them to the built gameplay manifest. Commit the notes/fingerprint and run the normal full build/verification before release. If the first build stops because the fingerprint is stale, complete the review/stamp step and rerun it; do not remove the freshness check. A changed fingerprint alone is not a substitute for writing accurate notes.
- If both platforms change, write separate notes describing what actually shipped on each. Maintenance-only changes must not recycle old gameplay notes into a new announcement.
- Keep source private. Use the existing verified desktop publisher, permanent public download link and web deployment flow. HerbyBot automatically posts notes plus the download/play link after availability checks; only the Primalbound opt-in role may be pinged, once per release. Keep duplicate prevention and silent edits intact. Do not bypass verification or manually double-post announcements.
- Before reporting a release complete, check the published build/deployment and confirm HerbyBot saved the corresponding visible patch notes in the correct desktop/web channel. If blocked, report the specific remaining problem; do not claim delivery without evidence.

Follow these requirements in current work and carry them forward when creating new milestone branches or release workflows.

## Desktop patch release numbering

Use dotted patch numbers between major milestones: M36.6 is followed by M36.7. Keep the existing campaign save schema (330 for this candidate) unless a real format change requires a documented migration. Set the player-facing version in project.godot (M36.7 uses 0.36.7). The verified publisher encodes patch separators as hyphens: remote branch ai/primalbound-world-m36-7, workflow .github/workflows/m36-7-ci.yml and M36-7 artifacts. Each README top section describes only that exact patch. A differently named private local branch may push the exact verified commit to the required remote candidate branch; do not reset another working copy's branch.
