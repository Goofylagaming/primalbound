# W40.3 fossil fieldwork contract

Private candidate based on verified W40.2 `a19233ee1cbdb939ceec6222d5d70bbd48c241c0`. This document describes the candidate, not a public release.

## Problem and source reachability

The 10,000 campaign encounters represent only ten fossil species: forty unique fragments. The W40 Compy opportunity adds one species, for forty-four. Pale Thunderer requires forty-five fragments and Riftback Sovereign sixty, so their existing gates cannot be reached from those sources alone. Older unlock tests supplied archive records and did not establish gameplay acquisition.

Targeted recovery supplies real fossil sources without reducing Ancient requirements or raising Growth, Prime or combat stats.

## Player flow and costs

- Expedition Operations → Fossil Archive contains a searchable, grouped catalog, twelve targets per page, with four-piece collection progress and discovery-stage locks.
- All 166 natural catalog species are targets. Six hybrids and individual `bred-*` identities are excluded. Ownership of the target is unnecessary.
- Biology I and an actual clear of the target's discovery stage are required: `save.stage > target.unlock`. A selected expedition region must already be available.
- Plan recovery selects the target and forces a three-node Recover route. Local wildlife defends the excavation; recovered fossils belong to the selected species.
- The modifier reserves one extra Stone and multiplies normal Recover Bones by 0.9 before integer rounding. Recover threat and rare-specimen rules remain unchanged. Supply kits retain their costs, research discounts and effects; rare chance remains capped at 42%.
- Targeted recovery replaces other route conditions. It cannot combine with Challenge, weather, regional opportunities or Prime Territory; weather-only research bonuses do not apply.
- A complete route holds three fossil finds. Duplicate pieces remain possible. Partial or failed routes return only cargo from cleared nodes. Empty retreat returns no cargo and does not refund entry supplies.

## Frozen jobs and collection

Schema 22 adds no fabricated discoveries. Schema 21 jobs and ordinary route generation retain their original terms. A targeted job carries `fossilRecovery` version 1: target, region, original frontier, captured unlock and manifest. `dig-v1-` tokens also identify jobs whose metadata is missing.

The stable local manifest binds the frozen identity, node encounters/finds/Bones, crew snapshot, kit, rare chance and review token. This is corruption/staleness detection, not server anti-cheat. Node start, result and extraction validate it. Combat loading compares the target and rare chance again before starting a battle. Later research, frontier or source-power tuning cannot reprice a held run.

Extraction checks cargo against cleared nodes and validates fragment counts and currency capacity before changing anything. Invalid terms, missing targets or overflow leave the entire return held; no partial Bones, Insight, archive records or route honours are applied. Normal Archive set, duplicate and milestone rewards apply once. Targeted routes do not advance weather or opportunity counters. Exact individual crew honours are credited only for a completed extraction.

## Verification scope

Focused tests cover all targets and twenty regions; stage/research/material/crew/assignment gates; canonical dispatch and stale terms; frozen snapshots; full, partial, empty, failed and duplicate collection; corrupt terms and reward overflow; asynchronous combat races; pure legacy migration; and separate-process reloads a year forward/backward.

The acquisition regression starts at frontiers 6,501 and 9,001 with a documented prepared campaign-sweep pack: 100 natural Growth, three Prime awakenings, zero Prime Growth, and gear constrained to real pre-clear sources and one-time quantities. Preparation funding is synthetic. Archive records, Insight, Biology, Stone supplies, Ancient Studies, regional Recover evidence and five-node Ancient Trail evidence are earned using the actual production/battle/collection APIs. Each seeded path takes forty-three targeted digs and satisfies all requirements for its corresponding late Ancient, with sixty or more earned unique fragments. This proves source reachability for those prepared paths; it does not measure a complete campaign grind, every team or the final Ancient fight.

The cloud-capacity regression includes 192 individuals, twenty distinct offspring, maximum bounded individual history/counters, three Unicode talent builds per individual, five Unicode equipment presets, 180 level-ten locked gear records, three facilities and all 166 natural fossil records. It retains the unchanged 250,000-byte cloud guard. It does not simultaneously fill every possible held job and queue.

Build and release verification must still bind accurate combined notes to the exact candidate commit. Public deployment and HerbyBot announcement verification remain separate release gates.
