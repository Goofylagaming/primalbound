# W38 private implementation — Regional Outlooks

Parent: verified W37 source commit 3a8871087bddc368c5953e996181fed2580d0be8. W37 remains frozen, draft and unreleased. W38 must not deploy before its parent is publicly verified; preserve the daily release cadence. This contract describes work to implement, not a delivery claim.

- Add optional regional-weather expeditions in all twenty regions. Standard routes and Challenge expeditions retain their existing conditions; regional weather replaces the manual modifier and cannot stack with a Challenge or Prime Territory.
- Each region has four named outlooks with explicit threat, Bones, rare-specimen and supply tradeoffs. Forecast the next three. There are no real-time windows, expiry timers or login rewards: outlooks persist until the player extracts a weather operation after clearing at least one node. Empty retreats do not advance them. Partial non-empty returns advance conditions but award no full-route completion honour.
- Effects stay within the existing modifier envelope: fair 1.00 threat/1.00 Bones; wet 1.08/.92/+10 rare percentage points/1 Herb; dry 1.10/1.08/−4 points/1 Stone; rough 1.18/1.12/+4 points/1 Herb and Stone. Rare chance retains the existing 42% ceiling. Other original route, kit and research calculations remain authoritative.
- Save schema 18 adds bounded sparse per-region counters. Schema 17/older migration must not mutate its source, invent prior weather visits, alter inventories or reprice/reinterpret held operations, missions, dungeons or Hunts. Old operations without weather metadata remain old operations.
- Canonically rebuild dispatch quotes from the latest save. Verify complete costs, crew snapshots, conditions and generated encounters/cargo; reject tampering or stale counters. Deep-copy new dispatched snapshots. Names, supply balances and loadouts must not alias mutable review data.
- Freeze outlook metadata with the dispatched run. At collection, compare its reserved counter before any rewards change. Advance exactly once after successful non-empty extraction. Duplicate, stale or malformed returns grant no partial rewards or counter changes.
- Provide a region outlook board and explicit planner choice, show all tradeoffs and the held run’s frozen outlook, and explain that clock changes/offline time do not move the forecast. Use canonical Journal links and existing role/crew eligibility.
- Verify full/partial/empty extraction, duplicate/stale/tampered actions, old-save and separate-process reload, forward/backward clocks, modifier ceilings, no effect on standard/Challenge routes, all twenty regional matrices and deterministic combat. Preserve source/cloud/bundle/fingerprint gates, write W38-only notes and verify the real UI before calling the candidate ready.

Other Arc 4 systems (reputation, research, migration, resource surges and World/Desktop changes) remain separate design work. Notion writes are still awaiting the previously requested permission.

## Local candidate verification

Gameplay: 728 tests. Cloud: 33 tests. Startup bundle remains below the unchanged 450000-byte / 148000-gzip limits. The new weather matrix covers actual combat in all twenty regions, four profiles and three seeds. Controller tests cover engine-load races and stale node outcomes.

Fresh localhost:4181 browser save: empty retreat kept Clear Canopy; the starting three-companion pack cleared all three nodes; 73 Bones and three fossils stayed held until collection, which advanced only the forest to Rainwater Tracks. Missing Herbs then blocked the wet route. Reload retained 523 Bones and the outlook. The Journal Frostfang link opened Frostfang Whiteout, locked until stage 151. Browser error log was empty. Local evidence is in .release-evidence/; no public deployment or announcement is claimed.
