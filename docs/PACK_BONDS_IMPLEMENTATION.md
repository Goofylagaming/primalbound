# W41 private candidate — Pack Bonds

Implements the contract in [PACK_BONDS_DIRECTION.md](PACK_BONDS_DIRECTION.md), building on public W40.4 and the private deployment-verifier repair. This candidate is not published. Behaviour traits and the broader roadmap remain unfinished. No Notion checklist is marked complete by this document.

## Player contract

Exact individual pairs earn one shared venture from a genuine first campaign clear, a fully extracted operation, a fully collected dungeon or a victorious Ancient collection. The original participating crew includes downed members. Changing the selected pack does not transfer credit. Practice, repeated campaign farming, sweeps, idle missions, failed/empty/partial returns and uncollected cargo earn none. Historical wins do not infer new Bonds.

Familiar / Trusted / Bonded require 3 / 10 / 25 ventures. Stored scores cap at 63. Only the strongest selected pair contributes 1 / 2 / 3 rare-specimen percentage points to newly planned ordinary operations, within the existing 42% final ceiling. Challenges and Prime Territory receive no bonus. Bonds add no combat stats, currencies or new mandatory progression gate. Existing Growth caps and late-game requirements remain unchanged.

The operation planner shows the contributing pair, rank, bonus and final specimen chance. Dispatch revalidates the complete canonical quote; changes to its contributing relationship invalidate the review. New jobs freeze those terms alongside their nodes, crew and combat snapshot. Later bonding, research, clock changes or party switches do not reprice them. A versioned marker and canonical signature reject missing or altered held terms; cargo must match the cleared frozen nodes. Signature canonicalization tolerates PostgreSQL JSONB object-key ordering. Legacy held operations receive no bonus or new fields.

The individual profile shows partner names/species, active/reserve state, progress and next rank, with search, filters and eight partners per page. Existing formation controls summarize all current pairs; there is no new sidebar destination. Awakening, training and equipment changes retain relationships because membership uses individual IDs.

## Persistence and transaction evidence

Save format 24 adds `{version:1,members,pairs}`. Member IDs append without reindexing old relationships; triangular indices address unordered pairs. The strict 64-character alphabet stores 0–63. Dimensions, ownership, duplicate IDs, alphabet and codec version are validated before restore. Malformed data is rejected as a whole, with the original device bytes quarantined. Device upgrades preserve exact schema-23 originals alongside older recovery copies. An older client cannot downgrade a newer cloud revision.

Successful domain settlements credit Bonds inside the same pure result as rewards. Existing collection identity/capacity/overflow checks run first. Rejected and repeated collection leaves both rewards and Bonds unchanged. The campaign settlement has been extracted from the component into the existing on-demand gear action module so real battle results can be tested against the current pre-reward frontier. Profile editing and Bond display helpers also load on demand to retain the startup budgets.

Focused tests cover actual campaign, operation, dungeon and Ancient battles; downed/original crew; distinct hatchlings and no inherited parent relationships; thresholds and saturation; excluded activities; forged/stale quotes; missing/corrupt held terms; asynchronous combat-loader races; atomic overflow failures; original device copies and quarantine; JSONB-style key ordering; and separate-process year-forward/backward clock reloads with all held jobs.

`node scripts/pack-bonds-capacity.mjs` now exercises the production codec. The prepared 192-individual fixture contains all 18336 relationships, maximum Unicode names/builds/presets, 180 gear items, 166 fossil records, three reserve missions, three work orders, an operation, a dungeon and an Ancient simultaneously. The measured stacked save uses 242261 encoded bytes; the variant with a frozen bonded five-node operation uses 242042, below the unchanged 250000-byte cap. This is bounded persistence evidence, not proof that all arbitrary imported strings fit or that the synthetic preparation was earned in play. The real client HTTP/SQLite/reload regression also transports the dense table.

## Verification and release hold

The complete local build passed 833 gameplay tests and all 37 cloud tests, including key-order, schema-23 recovery and varied-pair attribution coverage. Final exact-commit CI must be recorded in the private PR before readiness is claimed. Restricted local networking initially blocked cloud tests; rerunning the unchanged suite with local test-server access passed. No production data was used.

The existing Stage 1 local guest test save had three owned starter companions and only Ragnar deployed. Adding Thorne and Swift through the interface and playing normally earned 12 first clears, including the first Elite. All three pairs reached Trusted at 12 ventures; reload retained Stage 13, 12 wins, names, gear and the exact pair progress. Partner search and reserve filtering were checked. No test fixture was injected into the browser or public game.

Keep this candidate and its accurate W41 patch notes private for the next meaningful daily batch. The prior W40.4 release/announcement completed at 2026-10-27 21:38:49 UTC; preserve the daily default and absolute six-hour minimum. No deployment or announcement is part of this private verification.
