# W40.4 capacity investigation

Historical research checkpoint `d055069b7e690f39700ad1575828ae5deb880277`, from verified W40.3 `c2326b0523dc152dfb21fcc2a5ed695f0a0d492e`. At that checkpoint production save format remained 22 and neither Bonds nor a production codec was implemented. The subsequent schema-23 integration is documented in [SAVE_ENCODING_CONTRACT.md](SAVE_ENCODING_CONTRACT.md); the measurements below describe the earlier script-only prototype.

The script now checks the private W41 production implementation; see [PACK_BONDS_IMPLEMENTATION.md](PACK_BONDS_IMPLEMENTATION.md). The table below remains the historical prototype measurement, not the current production report. Run `node scripts/pack-bonds-capacity.mjs` from `web/` for current results. The original W40.3 fixture has been extracted into a shared test helper without changing its 232834-byte result or its preservation assertions. New codec tests additionally cover 1000 diverse counter/clock/title round trips, zero versus missing fragments, Unicode builds, malformed data, ambiguous metadata and source immutability.

## Measured constraint

The fixture contains 192 owned individuals, maximum individual counters/history, three Unicode talent builds per individual, five Unicode equipment presets, 180 locked level-ten items, facilities, regional records and all 166 natural fossil records (999999 of each piece). Extend it with 24-character Unicode names for every individual and actual held jobs created by domain APIs. Eligibility and funding are synthetic capacity setup; this is not an acquisition or UI-accessibility proof.

The stacked case creates three two-member reserve missions, three ten-item work orders, a five-node operation, a dungeon and an Ancient Hunt, with the APIs accepting them together. Their frozen snapshots remain intact. A dense Bonds prototype contains all 18336 pairs plus its member table, with no truncation or relationships discarded.

| Scope | Existing save | With dense Bonds | Compact prototype with Bonds |
| --- | ---: | ---: | ---: |
| Ledger, archive and gear | 232834 | 254676 | 216060 |
| Maximum names added | 247968 | 269810 | 231194 |
| Names plus five-node operation | 253750 | 275592 | 236976 |
| Missions, work orders and all held routes | 263279 | 285121 | 246505 |

The unchanged cloud limit is 250000 bytes. Existing encoding already exceeds it in the two stronger cases before adding Bonds. This is a release-batch concern; do not publish the pending batch on the strength of the earlier narrower capacity fixture alone.

## Prototype and remaining work

The script-only codec stores ten bounded deed totals in fixed-width base-36 positions, with exact original time and title metadata. Fossil records use four ordered numeric slots, preserving missing pieces separately from zero. Names, species IDs, offspring, talents, item IDs, loadouts, currencies and complete held snapshots are unchanged. Decoding is checked against the entire original object. The result does not depend on repeated names or matching counter values being compressible.

This is not general JSON compression, a larger upload limit, data pruning or a production migration. Explicit codec versions and strict dimensions/ranges reject ambiguous data. The source module is under `scripts/lib/`; no gameplay or persistence path imports it.

Before production: freeze field/enum ordering, integrate an explicitly versioned persistence format without changing runtime domain state, validate cloud and device imports, and cover every local/cloud write, backup, recovery, stale-tab check and restore path. Verify that migration never rewrites the original until the new save succeeds. Bound actual encoded bytes and preserve safe failure when an unusually large import still exceeds the cap. The measured fixture leaves 3495 bytes for Bonds metadata, not an unlimited allowance or proof for every possible imported string/count.

Then implement and verify the complete Bonds contract in PACK_BONDS_DIRECTION.md, including transaction credits, frozen quote benefits, exact individuals, profile/formation UI and unchanged combat caps. Reconcile the release title and combined notes to what is actually implemented and verified. Do not announce this prototype as a player feature.
