# W40.4 — Compact saves and verified upgrade recovery

Format 36 packs equipment ids and fields for cloud capacity. See [COMPACT_GEAR_SAVES.md](COMPACT_GEAR_SAVES.md). The sections below are the W40.4 envelope and remain the history of that change.

Private implementation after the W40.4 research checkpoint `d055069b7e690f39700ad1575828ae5deb880277`, based on verified W40.3. This implements save reliability, not Pack Bonds. Natural/Prime Growth, combat stats, enemy progression, reward formulas and inventory limits are unchanged.

## Format and scope

Save schema 23 permits an explicit `saveEncoding: 1` persistence envelope. Gameplay state stays in its existing plain form. Device writes, local account copies, pre-cloud-restore copies, imports and cloud PUT requests use one serializer. The normal restore path decodes before domain normalization. Human device exports can remain plain JSON; confirmed cloud-revision downloads retain their original data, including compact fields. Both forms import through the same guarded flow.

Version-one positions are fixed in saveEncoding.js, independent of a reordered UI catalog. A compact companion record contains ten bounded deed totals plus exact original time/title metadata and untouched talent builds. Fossil records use four ordered numeric slots; null means absent, distinct from zero. Only shorter, known records are compacted. Unknown fields stay plain. Legacy malformed arrays cause plain persistence rather than acquiring new meanings. The envelope is omitted when its overhead would make a small save larger.

Strict schema/envelope versions, roster identity/count bounds, tuple dimensions, numeric ranges and enum indexes reject malformed encoded data. This is lossless storage, not anti-cheat or general JSON compression. Root fields, names, exact offspring IDs, equipment UIDs/loadouts, currencies, facilities and complete held snapshots do not change. Existing clock, stale-review and reward-settlement rules continue to operate on plain runtime data.

## Original copies and concurrent writers

Before a device write upgrades an older schema, the exact original string is copied to a numbered format-backup key and read back. Existing copies are not overwritten; equal copies are deduplicated. A failed copy blocks the write. A second current-byte check catches another tab writing during that copy. Legacy & Saves exposes the protected originals for JSON download using the existing recovery-copy controls.

Local replacement still preserves its original before-import bytes and rolls back failed writes. Raw guard acceptance uses the same compact serializer as the actual write. Runtime cloud queue comparisons remain runtime comparisons; network serialization alone changes the transmitted data. Account and revision recovery therefore retain stale-tab protection without comparing encoded bytes to plain JSON by mistake.

Cloud writes retain the 250000-byte payload guard. Malformed compact data is rejected before persistence. A schema upgrade archives the exact previous cloud revision even inside the normal six-hour history interval. This archive and the update are one transaction: archive failure rolls back the new revision. Ordinary same-format saves retain the existing six-hour spacing and ten-revision retention.

## Capacity and verification

The expanded fixture contains 192 individuals with maximum-length Unicode names, full bounded individual history/counters/builds, five equipment presets, 180 level-ten locked items, all 166 fossil records, three reserve missions, three ten-item work orders, a five-node operation, a dungeon and an Ancient held together. Jobs are created through their actual domain APIs; eligibility/funding is synthetic. It measures 263279 bytes in runtime JSON and 220420 bytes in production persistence. A full proposed pair table would make persistence 242262 bytes; this is a capacity projection, not implemented Bonds behavior. Arbitrary larger imported strings/counts are outside this fixture and must still fail safely when over the unchanged wire cap.

Focused tests cover complete-object lossless migration, held data, unknown fields, invalid tuples, archive-copy failure, competing writers, local/account/cloud recovery, both backup forms, quarantine and separate-process clock reloads. An isolated real HTTP test invokes the actual client request function, validates the compact wire payload, stores it through the production transaction helper in SQLite, reloads it in another process and proves an oversized request cannot advance the revision. This test does not substitute for account-authentication coverage; existing account/security suites remain required.

Browser playtesting upgraded the existing isolated Stage 6 campaign from schema 22, displayed its original recovery copy, and reloaded with 1573 Bones, 35 Stone, five Insight, eight unique fragments and the same two Dodo fragment types. No browser errors were observed. Final exact-commit source/cloud/build/CI and release-batch gates are still required; no public deployment is claimed here.
