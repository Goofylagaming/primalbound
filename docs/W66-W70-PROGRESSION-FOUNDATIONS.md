# W66–W70 — Legacy & Collections foundations

Development batch based on W65 `c4a89d4a28fec23e1686b035491414f6b0655f77`. This is the first implementation batch across these milestones, not a claim that every W66–W70 roadmap feature is complete. Production availability must be verified separately.

## Included

| Milestone | First implemented slice | Still outside this batch |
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

Web save format advances from 30 to 31 so older clients cannot silently overwrite these new claim IDs. The existing Journey version-1 ledger is retained; there is no new currency, database table or companion migration. Normal cloud saves cannot erase earned or claimed new milestones. Explicit archived recovery remains separate and archives the displaced save. Web and World saves remain separate.

Journey state rules are split from presentation metadata. Startup consumers load only state; journal labels and planning screens load on demand. The original 450,000-byte / 148,000-gzip-byte startup budgets remain unchanged. A fixture preserves the complete thirty-goal W65 catalogue and verifies no old thresholds, rewards or descriptions changed.

## Verification and release

Local verification performed before the first candidate commit: 34 pure-model tests and JSX/JavaScript syntax checks. Full game, migration, cloud and browser results are not implied by those checks.

The branch-scoped private build applies checked integration against the exact inspected W65 Journey blob, runs full Web/cloud regressions, builds actual assets, enforces existing budgets, stamps the reviewed notes, runs existing W61–W65 browser acceptance plus twelve new desktop/mobile cases, then commits the integration only to `feature/web-w66-w70-foundations`. It does not merge, deploy, publish or alter player data. Inspect actual run results and final head before reporting success.

Before release, compare against the latest production branch, verify exact-head build/tests, coordinate cloud format-31 support with the browser deployment, update the player-guide/wiki source, and verify both published deployment and the single HerbyBot announcement. Do not describe the whole W66–W70 roadmap as completed by this foundations release.
