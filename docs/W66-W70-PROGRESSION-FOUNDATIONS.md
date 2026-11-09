# W66–W70 — Legacy & Collections foundations

First implementation batch based on W65 `c4a89d4a28fec23e1686b035491414f6b0655f77`. This is a development candidate, not a claim that every W66–W70 roadmap feature is complete or that the batch is live.

## Included

| Milestone | Implemented in this batch | Still outside this batch |
|---|---|---|
| W66 Legacy | Three permanent goals, shared Legacy record ranks, explicit one-time rewards | Spendable legacy points, prestige/reset systems, passive account-power bonuses |
| W67 Species Mastery II | Three mastery goals, species-wide current/next-rank planner | Branching skill trees, new combat specialisations or mastery respecs |
| W68 Sanctuary II | Decoration goals and a planner separating available residents from saved assignments | Habitat upgrade purchases, new assignments, passive production bonuses |
| W69 Genetics II | Lineage milestones and exact partner advice for selected species and one-/two-copy gene targets | Recessive inheritance, new gene types, altered breeding probabilities |
| W70 Collection Journal | Filterable unique-species catalogue, owned/missing and maturity counts, collection rewards | Cosmetic reward items or additional profile showcase controls |

## Player guide

Open **Expedition Journal → Legacy & Collections**. The mobile Journal section selector includes the same destination. The five section buttons show Legacy, Species Mastery, Habitats, Genetics and Collection.

Fifteen new goals join the original thirty Journey milestones. They can be pinned to the existing Outpost tracker. Existing records count toward them. Viewing a milestone never pays it; use its claim button or **Claim ready progression rewards**. Claims use the existing all-or-nothing Journey transaction. Claiming from the new page selects only these fifteen goals; it does not silently claim unrelated old goals.

Earned goals stay recorded after changing your team, retiring a companion or changing habitat assignments. The Legacy record title progresses at 0, 3, 6, 10 and 15 new goals. These titles describe your record only: no combat bonuses, spending currency or campaign reset is introduced.

Species Mastery uses the current 10/25/50/100/250-win ranks. Companions of the same species share that species record. Hybrids are excluded from mastery. Collection counts use the canonical species catalogue; duplicates are shown as individuals but count once toward distinct-species milestones. Retired owned companions remain in the collection.

Habitat planning uses the current Sanctuary reserve-eligibility function. It distinguishes available residents from saved assignments and shows how many additional available residents a locked decoration needs. It never assigns, recalls, retires or spends anything. Open Sanctuary, then Habitats, to make the actual change.

The Genetics adviser fixes one owned parent and compares partners from the current breeding engine. Choose a desired species, optionally a gene, and one or two required copies. Ready pairs are ranked before blocked pairs; target probability then determines order. The shown probability combines the existing independent species roll with the exact gene-pair outcome forecast. Costs, incubation time and blocked reasons come from `breedingPlan`. A chance is not a guarantee. Opening this adviser neither creates an egg nor changes the Hatchery's selected parents.

## Save and safety boundary

Web save format advances from 30 to 31 so older clients cannot silently overwrite these new claim IDs. The existing Journey version-1 ledger is retained; there is no new currency, database table or companion migration. Ordinary cloud saves cannot erase earned or claimed new milestones. Explicit archived recovery remains separate and archives the displaced save. Web and World saves remain separate.

Journey state rules are split from presentation metadata. Startup consumers load only state; journal labels and planning screens load on demand. The original 450,000-byte / 148,000-gzip-byte startup budgets remain unchanged. A fixture preserves the complete thirty-goal W65 catalogue and verifies no old thresholds, rewards or descriptions changed.

## Verification record

Integration run **42613777316** succeeded on 9 November 2026 and committed the integrated source as **3632f1c03034761238b26c4286c193dee9a07152**. Its final unmodified `npm run build` tested that committed source and produced matching release metadata.

Observed results: **174/174 focused tests**, **1,507/1,507 full Web tests**, **56/56 cloud tests**, and **76/76 browser cases**. The full Web suite passed again inside the final production build. Browser coverage comprises 64 existing W61–W65 cases plus 12 new cases across desktop Chromium and WebKit layouts at 390px and 320px. New cases cover old saves, read-only planning, exact claims, reload/replay protection, breeding forecasts, filtering and pinned goals.

The initial mobile failure was a test navigation race: `isVisible()` was checked before the lazy Journal mounted. The helper now waits for its control to attach before choosing mobile or desktop navigation. The old-save case deliberately delays that chunk, and all three viewport cases confirm the delay occurred. No gameplay assertion was removed. A later commit-stage whitespace failure was resolved by emitting LF line endings for the mixed-line-ending Journal file; the whitespace gate now runs before expensive verification.

Verified gameplay manifest: `56bd95efb52d41c0261681ff56dce72b7ae0ac0edbfa82f2d1571ee46320b5a9`.
Reviewed notes identity: `88191cf8c37d1c303e09b6b5f31f6fed10cdd55f`.
Startup JavaScript: **443,930 bytes raw / 147,354 bytes gzip**, below the unchanged limits.

The temporary integration generators and duplicate templates are removed after integration. The W66–W70 workflow now has read-only repository permissions and verifies committed source and the existing notes fingerprint; it cannot automatically stamp notes, rewrite source or push a commit. The normal Development Validation workflow still runs the full production Web build and cloud regressions. Check both workflows at the exact current PR head before release; results above document the verified integrated baseline, not future changes.

## Release gates

This document and the committed notes are candidate documentation, not evidence of a production deployment. Before release, compare against the latest production branch, check exact-head validation, coordinate format-31 cloud support before clients write format-31 saves, update the live wiki, and verify the published deployment and single HerbyBot announcement. A rollback must retain format-31 readers; do not replace newer player saves with format-30 data. No production player records, credentials, database schema, World saves, store products or public announcements were changed by this development batch.
