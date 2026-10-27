# Ancient Hunts — W35.0 implementation contract

Source design: [Primalbound Future Feature Design Backlog, Arc 1: Ancient Hunts](https://www.notion.so/40202d9e2f9d81f58177cd94acc78bae). Baseline: verified W34.0 merge `f9af13a2c7851a8554009761d3cf4a2ea71b84e2`. This document describes implementation and acceptance criteria; it is not evidence that a release has shipped.

## Research, evidence and entry

Five dedicated natural Ancient Hunts live within the Operations screen rather than adding another sidebar activity. They are distinct from Mutants. Each requires a fully extracted Survey or Recover in its region, an Ancient Studies threshold, actual unique fossil fragments, a fully extracted five-node regional Ancient Trail, a cleared campaign frontier, and a one-time weakness analysis paid in existing Research Insight. Old operation history remains intact; migration does not guess target discoveries, kill credit, trophies or blueprints from old random Ancient names. Existing frozen operations may still earn valid regional evidence when fully extracted after the update.

| Ancient | Region | Campaign stage to clear | Ancient Studies | Unique fragments | Analysis Insight | Entry stamina |
|---|---|---:|---:|---:|---:|---:|
| Moss-Crowned Colossus | Verdant Expanse | 1,000 | I | 5 | 5 | 25 |
| Ashmaw | Ashen Badlands | 2,500 | I | 15 | 8 | 30 |
| Drowned Monarch | Drowned Delta | 4,500 | II | 30 | 12 | 35 |
| Pale Thunderer | Frostfang Reach | 6,500 | II | 45 | 16 | 40 |
| Riftback Sovereign | Eternal Prime Rift | 9,000 | III | 60 | 24 | 45 |

Review shows the actual frozen crew, formation, combat stats, entry price and full reward. Confirming pays once; the battle starts separately. Stale crew/equipment/stamina/record tokens cannot dispatch. Mission-away companions cannot enter or start. Prepared hunts resume after loading; a reload during combat becomes interrupted and pays nothing. Finished victories retain pending rewards until collection. Defeat or abandonment never deletes companions or equipment and never refunds entry stamina.

## Combat identities

The Colossus is a Brachiosaurus with root cover, a flank window, a two-target trample and ground pressure. Ashmaw is a Giganotosaurus whose eruption creates an exhausted damage window. The Monarch is a Deinosuchus alternating submerged/land pressure and ambushing the weakest survivor. The Thunderer is a Mammoth with an interceptable charge and a post-charge opening. The Sovereign is a natural Giganotosaurus with a piercing pulse and disorientation prevented by a living central Support, Scout or Defender, or a central Riftback Compass.

These encounters use the normal individual-Health combat engine and existing abilities, formation rules, equipment and growth. They have no mutation tag or campaign loot/first-clear rewards. Dedicated result handling must prevent campaign stage, normal gear, Mutant DNA, set drops and auto-advance credit. Fixed hunt tuning allows the prepared benchmark to experience every signature and clear all five across 20 seeds at unlock with 100% natural Growth, active Prime, eligible ordinary gear upgraded to level 10, no Ancient relics and no additional camp boosts. This is a preparation benchmark, not a promise for arbitrary packs. Existing campaign, dungeon and Prime balance remain unchanged.

## Rewards, Codex and crafting

First collection grants the hunt's permanent cosmetic crest, Ancient Codex record and relic blueprint once, plus 1.5 times its source encounter's Bones, half source Essence rounded to at least one, and 8/12/18/24/30 Insight respectively. Repeat collection grants one quarter source Bones; the first five repeat clears grant one Insight each, then Bones only. Rewards and first-clear records are atomic. Unsafe Bones/Essence totals or a full Insight bank retain the complete pending reward. No DNA, Mutation Shards or set gear is granted.

Five Legendary relic recipes require the corresponding collected clear, the cleared campaign stage, Crafting 20/25/30/35/40, existing Bones/Herbs/Stone and 3/4/5/6/7 Insight per unit. They occupy the existing relic slot and do not auto-equip. Mossguard Sigil heals a living wounded ally every fourth turn; Ashen Heart rewards Guardian warnings; Monarch Pearl protects a wounded wearer; Stormcall Charm grants early Guardian warnings; Riftback Compass anchors the Centre and rewards attacks against enraged bosses. Effects do not scale with upgrade level. They never enter ordinary campaign/dungeon loot pools.

Archive Field Tonic is an alternative stored tonic recipe at Crafting 5 and Biology I: 250 Bones, four Herbs and two Insight, 45 seconds, 25 Crafting XP. It uses existing tonic storage/cooldowns. It gives excess Insight a repeatable use without introducing a currency or changing the original tonic recipe. New Insight costs appear in the Workshop planner and confirmation, reserve with other materials, survive reload and refund atomically. Queued legacy orders retain their original identities and finish times.

## Save, UI and release gates

Save format 16 adds bounded hunt records, one frozen active hunt and one last report. Migration must preserve all version 0–15 progression, companions, operations, dungeon cargo, facilities and queued crafting. The hunt review needs a genuine backdrop, keyboard focus containment, Escape handling and focus restoration; closing it must not open another menu underneath. Blueprint links open the exact Workshop recipe without replacing a tracked goal. Legacy & Saves loads on demand with unchanged save/import/reset controls, preserving the startup budget.

Acceptance requires all legacy suites, focused evidence/analysis/entry/reward/reload/overflow tests, actual-combat signature and balance checks, relic acquisition/effect/crafting/refund tests, browser verification of the full research→hunt→claim→Codex→craft loop and failure/reload paths, accurate stamped notes, exact-commit CI, both public services live, public gameplay verification and HerbyBot's visible notes in the web channel. Do not mark the milestone delivered before these gates pass. Keep the broader development goal active for subsequent roadmap work.

## Publication baseline adjustment

W34.1 was published separately for the requested stamina reduction. Preserve its 30-route catalog and 3-13 entry costs. W35 must be reviewed and built on W34.1 merge `484f8984eaa870483493b1516111b5cabac27173` (PR 82), rather than reverting that release. Its catalog/UI and cost regression tests have been carried into this unfinished checkout. Do not repeat the W34.1 change as a newly delivered W35 feature.
