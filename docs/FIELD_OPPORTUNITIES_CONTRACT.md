# W40 implementation contract — persistent regional field opportunities

Status: state/save and interface implementation exists; final source/cloud/browser verification is in progress. Keep W39 frozen, use its verified source parent, and preserve the daily release cadence. This contract extends the Living Regions roadmap's events, migration, resource surges and danger states without timed login windows or new power caps.

## Catalog and availability

Every region has one current opportunity and previews its next three. The cycle is `(region index + full opportunity completions) mod 4`. It waits indefinitely, does not expire and is independent of weather. Planning/dispatch requires the region frontier and Field Scout standing (2); locked opportunities can still be inspected. Normal operations and weather remain available.

| Opportunity | Forced operation | Threat modifier | Bones modifier | Rare specimen bonus | Extra entry cost | Full-route completion materials |
| --- | --- | ---: | ---: | ---: | --- | --- |
| Exposed Fossil Bed | Recover | 1.06 | 0.92 | +2 percentage points | 1 Stone | 2 Stone |
| Herb Bloom | Survey | 1.04 | 0.90 | 0 | none | 1 Herb |
| Migrating Herd | Explore | 1.08 | 1.00 | +4 points | none | none |
| Predator Pressure | Hunt | 1.12 | 1.10 | 0 | 1 Herb | 1 Stone |

These replace the manual route condition and cannot stack with regional weather, Prime Territory or a Challenge. Original kit/type rules still apply. W39's Permit/Index explicitly apply only to weather, so they do not silently discount or boost opportunities. Rare chance keeps the original 42% cap. The new threat envelope stays below existing maximum manual conditions; verify actual combat rather than assuming the campaign audit proves event fights.

Migration selects a deterministic target creature from this region's actual encounters at or below the reviewed frontier, then restricts its three nodes to that eligible creature. Predator Pressure's last node selects the strongest already-available regional threat; it does not invent an uncleared Guardian, new boss clear or Ancient evidence. Preserve source stage, name, power and boss metadata. New opportunity routes resolve the known Wild Compys alias to the existing Compsognathus identity for portraits and fossil finds; the legacy campaign catalog itself is unchanged. Other opportunities use existing eligible region encounters. Ordinary encounters at the current frontier remain eligible; Guardian encounters require an already-cleared stage.

## State, quotes and settlement

- Schema 20 adds sparse capped per-region opportunity completion counters, no wall-clock progress and no historical completion inference. Old jobs and all W39 records retain original terms. Save input is never modified.
- Seed an opportunity's encounters and fossil rolls from its version, region and completion counter, independently of dispatch sequence and clocks. Empty retreats, partial returns or failures cannot reroll it. Newly cleared frontier changes may legitimately expand eligibility and require a fresh review.
- Canonical dispatch verifies the forced type, opportunity step, target, entry costs, kit, crew, exact generated encounters/cargo and completion-material snapshot against the latest save. Deep-clone all new snapshots; ordinary and weather quote seeds retain their original behavior.
- Full successful extraction advances exactly one regional opportunity counter, earns normal full-route standing and credits the frozen completion materials once. Partial/empty/failed returns grant no completion materials and do not advance the opportunity; cleared base cargo may still be extracted through the original rules. Opportunities do not advance weather or invent full-weather research evidence.
- Check the reserved counter, version, profile, target and frozen bonus before any collection write. Check Bones, Insight, Herb and Stone safe-integer capacity before changing any reward, standing, evidence, history or counter. Overflow, stale, duplicate or malformed actions hold all rewards atomically. Do not impose a new lower stock limit on existing saves.
- A complete old held job without opportunity metadata never gains an invented opportunity bonus. Advancing or researching elsewhere never reprices a held job. Preserve interrupted-node and stale-battle protections.

## Player flow and required verification

Extend the existing Regional Outlook board with an opportunity card, target where relevant, three-step preview and a plan action. The operation planner makes forced type, threat/reward tradeoffs, exact supply cost and full-route-only materials clear. Held cards show frozen terms and distinguish cleared cargo from conditional completion bonuses. Use existing canonical Journal navigation, not another sidebar destination.

Required before readiness: all twenty regions × four opportunities; real generated target legality; anti-reroll across retreat/failure/reload/forward/backward clocks; full/partial/empty/duplicate/stale/overflow settlement; no weather/research/Challenge stacking; old save/job migration; frozen snapshots and alias checks; actual battle matrix; maximum save budgets; focused and inherited source/cloud tests; full build and reviewed/stamped notes; real browser play; exact-head CI. Public release additionally requires the verified parent, cadence, published assets and visible matching HerbyBot notes.

If the next public batch includes an unpublished W39 parent, its combined notes must describe both standing/research and the completed W40 work. Do not silently replace unpublished parent features with W40-only notes or claim a separate W39 release without publication evidence. The current audit-only notes are a development checkpoint and must be rewritten around the actual finished batch before any release.

The all-stage campaign audit is one completed preparation step. It does not complete this contract, the broader Living Regions arc or the overall development goal.

## Candidate implementation and local verification

The implementation now includes schema 20 state/save, canonical opportunity quotes, counter-derived seeds, forced routes, frozen targets/bonuses and atomic material collection. Normal, researched-weather and Challenge quotes are compared in full against fixtures generated from exact W39 parent 7d0bd3f914ecd30a4415ea260181e3028f9e843d. The original W37 goldens remain in regression. Twenty regions × four opportunities × three spread combat seeds complete actual three-node routes and collection using the existing prepared late-game formation; no new Growth cap was added.

All 762 gameplay tests and 33 cloud tests pass locally. Focused cases cover full/partial/empty/failure collection, stale and malformed jobs, all resource overflows, loading races, immutable snapshots, no research/weather stacking, interrupted reload, year-forward/backward clocks and conservative old-save migration. Maximum populated opportunity counters fit the unchanged cloud cap alongside Unicode builds and regional research records.

Fresh localhost:4183 browser play used only the starting pack at 1% Growth, normal gathering and normal battles. One Survey earned 2 Field Scout standing. A normally gathered Stone funded Exposed Fossil Bed: entry spent 1, full collection paid 2. A one-node Herb Bloom extraction paid no Herb, granted no standing and left the same opportunity. Full Herb Bloom then paid 1 Herb; migration showed Compsognathus and completed; Predator Pressure spent the Herb and paid 1 Stone. Sixteen real node battles were won: five full routes (one normal plus four opportunities) and one partial return. Final observed resources were 816 Bones, 0 Herbs and 3 Stone, with 8 standing, five full returns and 19 Insight. Weather remained Clear Canopy and no full-weather research proofs were invented. Reopening the browser retained the campaign. Browser errors were empty.

The board now separates Weather, Field opportunities and Regional research. Candidate readiness still requires final exact-commit build/CI and final reload/screenshot checks. No W40 deployment or announcement is claimed. Public baseline remains W38 at the last check; release notes combine the unpublished W39 parent with W40 and must be reconciled again before release.

Final pre-commit browser reload retained four regional opportunity completions, 8 standing, five full returns and 19 Insight, with 816 Bones, 0 Herbs and 3 Stone. All three board categories remained accessible and the current opportunity returned to Exposed Fossil Bed. Current-build console errors were empty. Screenshot proof is stored locally in .release-evidence/w40-field-opportunities.png.

Navigation follow-up: the real Journal Frostfang link correctly opened its locked regional preview, but switching to Operations exposed a pre-existing selection mismatch (visible Verdant, review still Frostfang). The new navigation handler resets staging to an actually available region while keeping locked-region inspection intact. This fix requires a fresh built/browser verification and exact-head CI.

Verified the navigation fix in the rebuilt browser: Journal → Regions → Frostfang → Field opportunities retained the locked Frostfang preview; switching to Operations then displayed and reviewed Verdant consistently, with a valid 20–25 Bones preview and enabled dispatch. No resources were spent.
