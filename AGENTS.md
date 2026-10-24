# Primalbound development instructions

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

After M21, label every update in sequence: M21.1, M21.2, M21.3, and so on. Keep the major save schema at 211 for patch releases unless a real save-format change requires a documented migration. Store the player-facing version in `project.godot` as `0.21.<patch>`; show the dotted form (such as M21.1) in README headings and release notes. For the verified publisher's branch/workflow contract, encode the patch separator as a hyphen in branch and workflow names: M21.1 uses `ai/primalbound-world-m21-1` and `.github/workflows/m21-1-ci.yml`; package artifacts use `M21-1`. Derive artifact names from `project.godot` so later patch builds keep the same pattern. Each README top section contains only the changes in that exact patch release.
