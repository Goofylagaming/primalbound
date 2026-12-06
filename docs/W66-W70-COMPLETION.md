# W66–W70 — Legacy, Mastery & Bloodlines

Completion candidate extending PR #145's verified foundations. This document describes implemented behaviour; production availability must be verified separately. Browser and World saves remain separate.

## Feature acceptance boundary

| Milestone | Implemented scope |
|---|---|
| W66 Legacy progression | Fifteen lasting achievements grant fifteen spendable account/save-wide Legacy points. Three capped tracks improve innate battle Attack, Health or new-egg nursery care. Free reviewed respec; no prestige wipe. |
| W67 Species Mastery II | Nine nodes across Predator, Warden and Adaptation branches. Prerequisite paths, five earned points per species, mixed builds, shared effects for all individuals of the species, and free reviewed respec. |
| W68 Sanctuary II | Three purchasable levels in each of five habitats, exact cost reviews, resident eligibility, and passive nursery care. Existing assignments and decorations persist. |
| W69 Genetics II | Two diploid recessive loci, persistent individual genomes, deterministic free sequencing, allele inheritance at egg creation, exact dominant/carrier/expressed forecasts, and recessive-target partner advice. |
| W70 Collection Journal | Searchable unique-species catalogue, ownership/group filters, maturity/retirement counts, permanent collection milestones, currency rewards and Legacy record titles. |

## Using the new systems

Open **Expedition Journal → Legacy & Collections**. On a phone, select this destination in the Journal section menu. Existing player progress counts toward fifteen new milestones in addition to the original thirty. Viewing progress never claims rewards; claim the displayed currency rewards explicitly. Milestones grant their Legacy point when earned, not when clicked or repeatedly claimed.

### Legacy: permanent account progression without a reset

Each of the fifteen new milestones grants one point. Duplicate or unknown milestone IDs cannot create more points. Each track accepts at most five:

- Expedition Ferocity: +1% innate battle Attack per point.
- Expedition Vitality: +1% innate battle Health per point.
- Nursery Knowledge: 1% shorter incubation per point for newly created eggs.

Attack/Health bonuses apply to the innate component, not equipment. They do not rewrite a companion's base stats. Review a purchase or a respec before confirming. Respec returns allocated points but never re-awards milestone currency, removes a creature or resets campaign progression. Points and claims travel with the existing cloud save; this is not a second transferable or cash-linked currency.

### Species Mastery: branching choices

The existing 10, 25, 50, 100 and 250 recorded-win ranks each grant one point. Hybrid species remain excluded. All individuals of the same species, including hatchlings, use one shared tree. Learn each branch in order; spend at most five points across all nine nodes.

| Branch | Root | Second node | Final node |
|---|---|---|---|
| Predator | +2% Attack | Pursuit: +3% Attack | Apex Focus: +4% Attack |
| Warden | +3% Health | Bulwark: +4% Health | Ancient Guard: +6% Health |
| Adaptation | +1% Attack/Health | Versatility: +2% Attack/Health | Natural Balance: +3% Attack/Health |

Node bonuses add to Legacy percentages before multiplying the innate statistic. A single branch does not consume all five points, allowing mixed builds. Species respec is free after review and preserves recorded wins. Combat previews, battle creation, estimated pack power, Training Grounds and new expedition snapshots use the same modifiers. Existing frozen encounters keep their old stats.

### Habitats: purchased levels and passive care

Each of Forest, Wetlands, Plains, Desert and Alpine has three upgrade levels. Three available reserve residents are required to buy an upgrade and to activate that habitat's passive nursery care. Active party members, retired companions and crews reserved in missions, operations, dungeons, Ancient Hunts, Ancient Rift or Ascent are not available residents.

| Upgrade | Bones | Stone |
|---|---:|---:|
| Level 0 → 1 | 2,000 | 10 |
| Level 1 → 2 | 6,000 | 30 |
| Level 2 → 3 | 12,000 | 60 |

Each active level grants 1% shorter new-egg incubation: up to 15% from habitats plus 5% Legacy Nursery Knowledge. This care reduction is applied after the existing Nursery Shelter reduction. The existing 15-minute minimum remains. An egg already incubating never has its ready time changed by a purchase, respec or assignment. Paid levels persist when residents leave; only the passive benefit pauses. Upgrades are not refundable.

### Genetics: recessive inheritance

The new loci are **Keen Instinct** (K/k, +2% innate Attack when kk) and **Deep Vitality** (V/v, +3% innate Health when vv). One recessive allele is a carrier and gives no trait bonus. Existing Apex Instinct/Ancient Hide/Adaptive Nature gene rolls and parental mutation inheritance are retained.

At 25% Growth, a non-retired companion can be sequenced for free. For a previously unsequenced companion, the game assigns a stable, identity-based dominant-or-carrier result, never a two-recessive expressed result. This is a game rule, not a claim about real genetics or a previously recorded hidden trait. Sequencing never rerolls a recorded genome or gives an existing adult an immediate expressed bonus. Unsequenced parents count as dominant until sequenced.

Each new egg inherits one allele from each parent at each locus. Two carriers produce 25% dominant, 50% carrier and 25% expressed outcomes for that locus. The Hatchery displays the exact distribution for the selected parents. The partner adviser can target an offspring species, the original gene combination, and an expressed recessive trait together. Probabilities combine the independent rolls; they are not guarantees.

The egg stores its inherited genome immediately. Reopening, reloading or hatching never rerolls it. JSON, compact persistence, cloud saves and lineage records retain the genome. Existing unsequenced eggs and companions are not rewritten. Close-relative restrictions, egg/offspring caps, cooldowns and existing costs remain in force.

## Safety and persistence

This batch uses save format **32**. Format 20/23/29/30/31 originals continue to import conservatively; missing new fields do not invent purchases, allocated points or genomes. Malformed new fields are rejected instead of silently removed. Older browser clients cannot overwrite a format-32 cloud save. Ordinary cloud saving also refuses to erase purchased habitat levels or erase/reroll recorded genomes. Explicit archived recovery retains the displaced save and remains the separate intentional rollback path.

All progression mutations are reviewed and rebuilt from the latest state at confirmation. Duplicate, modified, underfunded or stale confirmations fail without partial spending. Unrelated wallet accrual is preserved. Progression changes are blocked while a battle is active/preparing, while Offline Journey is prepared, or while a mission/expedition/hunt/Rift/Ascent assignment remains active. New frozen expedition snapshots capture perks; old snapshots and pending unsequenced eggs keep their original terms.

The original startup limits (450,000 raw / 148,000 gzip JavaScript bytes) and 250 KB cloud-save limit remain unchanged. Habitat and project action code is lazy-loaded; normalizers remain available at startup. No paid API, paid random rewards, cross-player currency or account-authoritative multiplayer claims are introduced.

## Verification record and release gate

Local: 79 focused completion checks cover budgets, prerequisites, reviewed spending, refund semantics, frozen snapshots, real combat, genotype enumeration, breeding/egg restoration, cloud transitions and dense saves. The existing 1,508-test Web regression suite and 56-test cloud suite passed before the additional completion/cloud tests were appended. The first completed local build stayed within the unchanged startup budget at 446,363 raw / 147,757 gzip JavaScript bytes. These are development observations, not a production-release claim.

A local Chromium attempt was blocked by the execution environment before loading the page. Native desktop Chromium and mobile WebKit acceptance therefore run on the private GitHub runner, including all existing W61–W70 cases plus the new completion cases. Final exact-head CI, native screenshots, stamped notes, format-32 cloud/browser rollout, published wiki and HerbyBot receipt must be verified before marking the release done. W71 implementation must not overtake this gate.
