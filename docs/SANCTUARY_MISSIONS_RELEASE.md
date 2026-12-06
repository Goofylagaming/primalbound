# Sanctuary Missions — 22 October 2026 (Brisbane)

Built on `5cc9930607a804ca65aa3ef4e0119b1f8e40e9e4`, including the merged SQLite/offsite-backup implementation. No server files, live database settings, credentials, other projects or paid services are modified.

## Included

A mission board inside Sanctuary, not another sidebar page. Four fixed-duration assignments: Fernwood Foraging (15 minutes, stage 1), Fossil Recovery (30 minutes, stage 51), Outpost Supply Run (60 minutes, stage 251), Guardian Reconnaissance (120 minutes, stage 1001). Exact base returns are shown; only Bones, Herbs and Stone are awarded. One or two owned reserve companions can be assigned per mission. No stamina, materials or currency are charged.

Start with one assignment slot. Collecting five completed missions unlocks a second; collecting twenty unlocks a third. Timers survive saves, imports and reloading. A long absence finishes the booked assignment only: no automatic repeating. Returned teams stay reserved until manually collected. Individual and bulk claims validate every selected assignment atomically; unique monotonic record IDs prevent stale buttons from claiming a later job.

Average crew growth adds 5% yield per 25% growth, preferred roles add 5% each, and a second companion adds 10%, for up to 40% total. Fractional final resources are rounded down. The review shows exact output before dispatch. Terms are fixed on dispatch: subsequent growth/equipment changes do not increase that job's return. Edition-one route definitions retain their original durations and rewards.

No permanent losses or random failure. Unfinished teams can be recalled after confirmation, immediately returning companions with no rewards or completion credit. Ready teams are collected rather than recalled. Dispatch/recall/collection controls are blocked while the battle overlay is open.

Reserved creatures cannot enter the active party through normal controls, saved packs or hatchling deployment. Real battle, sweep, dungeon and Titan entry reject a conflicting party. Assigned parents cannot breed; parents still recovering from breeding cannot dispatch. Equipment and growth remain editable because rewards are fixed. Training Grounds remains a no-reward simulation and does not recall assigned creatures.

Outpost shows assignment status and a Sanctuary ready badge. Sanctuary adds On mission and Reserve filters and clear away-state cards. Missions do not fabricate skill XP, weekly/daily battle or gathering credit, DNA, boss equipment, or campaign progression.

## Compatibility and limits

Optional version-one `missions` field added to the current version-seven game save. Existing saves start with no assignments and no retroactive completions. Existing Skills, Workshop, Journey, packs, inventory, locks, breeding and accounts remain unchanged. Invalid imported jobs that conflict with the active party or missing companions are discarded without rewards, instead of stealing the party or inventing replacements. No extra mission reward ledger or unbounded event history is stored.

The economy remains client-calculated, like the rest of the web game. Local duplicate-action checks are not server-authoritative anti-cheat, and edited saves/clocks are not authenticated evidence of elapsed work. No new external asset pack is bundled in this release.

## Validation

328 game/domain tests pass locally: 296 existing plus 32 mission tests. Tests include immutable previews, confirmation revalidation, slot thresholds, role/growth rewards, fixed returns, partial/early claims, recalls, duplicate/bulk claims, nonfinite balances, malformed records, save/cloud-validator round trips, reserved-companion entry points and state preservation.

Production build passes the existing startup budget. The mission UI/CSS loads with Sanctuary on demand. Startup JavaScript is 439,240 bytes (144,167 gzip), under the unchanged 450,000 / 148,000 limits.

Browser checks use the compiled production JS/CSS in an isolated document because URL navigation is blocked by the browser environment. Storage and account responses are test doubles, the external font import is omitted, and unavailable portraits use fallbacks. Checks exercise all 17 activities at 1440/820/390/360 widths (68 navigation/layout checks), dispatch review/cancel, reservation controls, recall review/cancel, completion/collection and preservation of skills/contracts/party. No page errors or horizontal overflow were observed. These are not an authenticated production cloud-save round trip.

Local full server tests cannot start all fixtures without the existing pg/cloud dependency installation; 14 checks passed and 3 fixture/module checks failed in that incomplete environment. The release gate must install the declared server dependencies and run the entire unchanged server suite before production is advanced. Do not report those local failures as successful tests. Actual CI and deployment results are reported after verification.
