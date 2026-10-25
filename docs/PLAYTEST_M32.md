# Primalbound World M32 playtest

M32 adds seeded regional events, player-driven Expedition Operations and a quiet Journal readiness index. Events and operations are optional; campaign progression, companion ownership and M31 profile/loadout data remain intact.

## Regional events

- Visit a map and find its `FIELD EVENT` marker. The event ID and location stay deterministic for that map.
- Rare herd events record a sighting and track evidence for the map's stable Field Guide species ID. Existing track and nest clues remain available across maps.
- Review the description and Bones/material reward before resolving it. Predator Hunts and Settlement Raid Warnings use a local encounter; other events resolve at the marker.
- A full Bones wallet or insufficient shared-stockpile/pack room rejects the whole reward. Resolved events cannot pay again.
- Events do not expire, rotate by calendar date or change when the device clock moves backward.

## Bones route help

- The Mosswatch Lodge screen explains the starting route and crew requirement: Fernwood Foraging pays 40 Bones after 15 minutes at frontier 1; Fossil Recovery pays 120 after 30 minutes at frontier 51.
- Starter companions must be in Reserve to dispatch. At the Companion Armoury, uncheck one starter and apply the smaller active party; then select that companion on the Lodge Board and collect the mission there when ready.

## Expedition Operations

- At Mosswatch’s physical Expedition Board, choose a visited map, operation type, active or saved pack, and optional Field Kit. The review shows the seed, exact supply cost, base reward and deeper-route reward.
- Dispatch freezes those terms. Travel to the selected map and follow its operation marker. Survey/recovery objectives require interaction; encounter objectives require defeating the marked threat.
- After three objectives, extract for the base reward or explicitly continue for two more objectives and the reviewed deep reward. Trailblazer challenges require all five and save a permanent clear/best-depth record without currencies.
- Active operations survive saves and reloads. Retreat gives no reward, and companions are never permanently lost. No operation uses a background timer.

## Journal and persistence

- Open Field Events & Readiness from the Field Guide or pause menu anywhere. It indexes visited-map events, Lodge returns, eggs, finished Workbench orders, claimable weekly contracts and unclaimed Journey rewards without pop-up spam.
- Status is available anywhere; dispatch and extraction require the physical Lodge/field markers.
- M32 writes schema 320 to `user://m32_progress.json`, imports valid M31 progress without changing `user://m31_progress.json`, and keeps event claims, operation snapshots and challenge records through a new campaign.
- Source verification includes M32 state/save/event/clock tests and every inherited M31 suite. Packaged verification runs the same suite against the Windows build.
