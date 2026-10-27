# W40 implementation contract — persistent regional field opportunities

Status: designed; runtime implementation and UI remain open. Keep W39 frozen, use its verified source parent, and preserve the daily release cadence. This contract extends the Living Regions roadmap's events, migration, resource surges and danger states without timed login windows or new power caps.

## Catalog and availability

Every region has one current opportunity and previews its next three. The cycle is `(region index + full opportunity completions) mod 4`. It waits indefinitely, does not expire and is independent of weather. Planning/dispatch requires the region frontier and Field Scout standing (2); locked opportunities can still be inspected. Normal operations and weather remain available.

| Opportunity | Forced operation | Threat modifier | Bones modifier | Rare specimen bonus | Extra entry cost | Full-route completion materials |
| --- | --- | ---: | ---: | ---: | --- | --- |
| Exposed Fossil Bed | Recover | 1.06 | 0.92 | +2 percentage points | 1 Stone | 2 Stone |
| Herb Bloom | Survey | 1.04 | 0.90 | 0 | none | 1 Herb |
| Migrating Herd | Explore | 1.08 | 1.00 | +4 points | none | none |
| Predator Pressure | Hunt | 1.12 | 1.10 | 0 | 1 Herb | 1 Stone |

These replace the manual route condition and cannot stack with regional weather, Prime Territory or a Challenge. Original kit/type rules still apply. W39's Permit/Index explicitly apply only to weather, so they do not silently discount or boost opportunities. Rare chance keeps the original 42% cap. The new threat envelope stays below existing maximum manual conditions; verify actual combat rather than assuming the campaign audit proves event fights.

Migration selects a deterministic target creature from this region's actual encounters at or below the reviewed frontier, then restricts its three nodes to that eligible creature. Predator Pressure's last node selects the strongest already-available regional threat; it does not invent an uncleared Guardian, new boss clear or Ancient evidence. Freeze original enemy identities and metadata. Other opportunities use existing eligible region encounters.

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
